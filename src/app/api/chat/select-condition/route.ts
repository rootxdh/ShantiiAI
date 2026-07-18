import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { ContentStatus, MessageRole, Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { buildProtocolCard, getProfile } from "@/lib/chat";

// User tapped a clarify option: anchor the conversation to that condition
// and serve the vetted protocol card.

const bodySchema = z.object({
  conversationId: z.string().min(1),
  slug: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const profile = await getProfile(session.user.id);
  if (!profile) return NextResponse.json({ error: "NO_PROFILE" }, { status: 403 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  const conversation = await db.conversation.findFirst({
    where: { id: parsed.data.conversationId, userId: session.user.id },
  });
  if (!conversation) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const condition = await db.condition.findFirst({
    where: { slug: parsed.data.slug, status: ContentStatus.PUBLISHED },
  });
  if (!condition) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const lang = cookies().get("lang")?.value === "hi" ? ("hi" as const) : ("en" as const);
  const built = await buildProtocolCard(condition.id, profile, lang);
  if (!built) return NextResponse.json({ error: "NO_PROTOCOL" }, { status: 404 });

  await db.conversation.update({
    where: { id: conversation.id },
    data: { conditionId: condition.id, title: condition.name },
  });
  await db.message.create({
    data: {
      conversationId: conversation.id,
      role: MessageRole.USER,
      content: condition.name,
    },
  });
  await db.message.create({
    data: {
      conversationId: conversation.id,
      role: MessageRole.ASSISTANT,
      content: built.intro,
      extractedJson: built.card as unknown as Prisma.InputJsonValue,
    },
  });

  return NextResponse.json({
    outcome: "MATCHED",
    conversationId: conversation.id,
    conditionId: condition.id,
    intro: built.intro,
    card: built.card,
  });
}
