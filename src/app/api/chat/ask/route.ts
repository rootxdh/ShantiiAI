import { NextResponse } from "next/server";
import { z } from "zod";
import { MessageRole, Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { scanRedFlags } from "@/lib/red-flags";
import { escalationPayload } from "@/lib/escalation";
import { getProfile } from "@/lib/chat";
import { getProtocolForUser, retrieveChunks } from "@/lib/retrieval";
import { generateGroundedAnswer } from "@/lib/generation";

// Follow-up Q&A in a condition-anchored conversation. Pipeline per turn:
// red flags (programmatic, first) -> retrieval (PUBLISHED, asana-filtered)
// -> grounded streaming generation -> persist with groundingIds.
// Response: text/plain stream on success, JSON for red flags / errors.

const bodySchema = z.object({
  conversationId: z.string().min(1),
  text: z.string().min(1).max(2000),
});

const DEVANAGARI = /[ऀ-ॿ]/;
const HINGLISH_HINTS = ["dard", "nahi", "hai", "mein", "neend", "kaise", "kya", "kar", "sakti", "sakta"];

function detectLanguage(text: string): string {
  if (DEVANAGARI.test(text)) return "hi";
  const lower = text.toLowerCase();
  return HINGLISH_HINTS.some((w) => lower.includes(w)) ? "hinglish" : "en";
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const profile = await getProfile(session.user.id);
  if (!profile) return NextResponse.json({ error: "NO_PROFILE" }, { status: 403 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  const { text } = parsed.data;

  const conversation = await db.conversation.findFirst({
    where: { id: parsed.data.conversationId, userId: session.user.id },
  });
  if (!conversation?.conditionId) {
    return NextResponse.json({ error: "NO_CONDITION" }, { status: 400 });
  }
  const condition = await db.condition.findUnique({
    where: { id: conversation.conditionId },
    select: { id: true, name: true },
  });
  if (!condition) {
    return NextResponse.json({ error: "NO_CONDITION" }, { status: 400 });
  }

  await db.message.create({
    data: { conversationId: conversation.id, role: MessageRole.USER, content: text },
  });

  // ---- 1. Red flags first (programmatic) ----------------------------------
  const matches = await scanRedFlags(text, [condition.id]);
  if (matches.length > 0) {
    const lang = DEVANAGARI.test(text) ? "hi" : "en";
    const flag = escalationPayload(matches[0], lang);
    await db.message.create({
      data: {
        conversationId: conversation.id,
        role: MessageRole.ASSISTANT,
        content: flag.message,
        redFlagFired: true,
        extractedJson: { type: "red_flag", severity: flag.severity, name: flag.name },
      },
    });
    return NextResponse.json({ outcome: "RED_FLAG", redFlag: flag });
  }

  // ---- 2. Retrieval (PUBLISHED only, asana contraindications filtered) ----
  const protocolResult = await getProtocolForUser(condition.id, profile);
  const allowedAsanaIds = protocolResult?.allowedAsanaIds ?? new Set<string>();
  const chunks = await retrieveChunks(condition.id, text, allowedAsanaIds);

  // ---- 3. Grounded generation (streaming) ---------------------------------
  const history = (
    await db.message.findMany({
      where: {
        conversationId: conversation.id,
        role: { in: [MessageRole.USER, MessageRole.ASSISTANT] },
        redFlagFired: false,
      },
      orderBy: { createdAt: "desc" },
      take: 7, // current user turn + last 6
      select: { role: true, content: true },
    })
  )
    .reverse()
    .slice(0, -1) // drop the just-persisted current user message
    .map((m) => ({
      role: m.role === MessageRole.USER ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));

  const { stream, final } = generateGroundedAnswer(
    condition.name,
    chunks,
    text,
    detectLanguage(text),
    history
  );

  // Persist once generation completes (observability: groundingIds + tokens)
  void final
    .then((result) =>
      db.message.create({
        data: {
          conversationId: conversation.id,
          role: MessageRole.ASSISTANT,
          content: result.text,
          groundingIds: chunks.map((c) => c.id),
          tokensIn: result.tokensIn,
          tokensOut: result.tokensOut,
          extractedJson: {
            type: "grounded_answer",
            sources: chunks.map((c) => c.source),
          } as Prisma.InputJsonValue,
        },
      })
    )
    .catch(() => {
      // stream errored; nothing to persist (no health data in logs)
    });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
