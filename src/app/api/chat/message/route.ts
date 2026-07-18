import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { ContentStatus, MessageRole, Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getLlmProvider } from "@/lib/llm";
import { scanRedFlags } from "@/lib/red-flags";
import { escalationPayload } from "@/lib/escalation";
import { buildProtocolCard, getProfile } from "@/lib/chat";
import { getDictionary, type Lang } from "@/i18n/dictionaries";

// First-contact chat turn: red flags -> extraction -> condition match ->
// vetted protocol card (verbatim from DB). Follow-up Q&A streams via
// /api/chat/ask once the conversation is anchored to a condition.

const bodySchema = z.object({
  conversationId: z.string().optional(),
  text: z.string().min(1).max(2000),
});

const DIRECT_MIN = 0.7;
const CLARIFY_MIN = 0.35;

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const userId = session.user.id;

  const profile = await getProfile(userId);
  if (!profile) {
    return NextResponse.json({ error: "NO_PROFILE" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const { text } = parsed.data;

  // Find or create the conversation
  let conversation = parsed.data.conversationId
    ? await db.conversation.findFirst({
        where: { id: parsed.data.conversationId, userId },
      })
    : null;
  conversation ??= await db.conversation.create({
    data: { userId, title: text.slice(0, 60) },
  });

  await db.message.create({
    data: { conversationId: conversation.id, role: MessageRole.USER, content: text },
  });

  async function assistantMessage(
    content: string,
    extra: {
      extractedJson?: Prisma.InputJsonValue;
      redFlagFired?: boolean;
      groundingIds?: string[];
    } = {}
  ) {
    return db.message.create({
      data: {
        conversationId: conversation!.id,
        role: MessageRole.ASSISTANT,
        content,
        extractedJson: extra.extractedJson,
        redFlagFired: extra.redFlagFired ?? false,
        groundingIds: extra.groundingIds ?? [],
      },
    });
  }

  // ---- 1. Programmatic red-flag scan before anything else -----------------
  // (extraction hasn't run yet, so use the UI language preference)
  const uiLang: Lang = cookies().get("lang")?.value === "hi" ? "hi" : "en";
  const preMatches = await scanRedFlags(text, conversation.conditionId ? [conversation.conditionId] : []);
  if (preMatches.length > 0) {
    const flag = escalationPayload(preMatches[0], uiLang);
    await assistantMessage(flag.message, {
      redFlagFired: true,
      extractedJson: { type: "red_flag", severity: flag.severity, name: flag.name },
    });
    return NextResponse.json({
      outcome: "RED_FLAG",
      conversationId: conversation.id,
      redFlag: flag,
    });
  }

  // ---- 2. Extraction against PUBLISHED conditions --------------------------
  const catalog = await db.condition.findMany({
    where: { status: ContentStatus.PUBLISHED },
    select: { id: true, slug: true, name: true, nameHindi: true, aliases: true, description: true },
  });
  const extraction = await getLlmProvider().extractIntent(
    text,
    catalog.map((c) => ({
      slug: c.slug,
      name: c.name,
      aliases: c.aliases,
      description: c.description,
    }))
  );
  const lang: Lang = extraction.language === "hi" ? "hi" : "en";
  const t = getDictionary(lang).extract;
  const extractedJson = extraction as unknown as Prisma.InputJsonValue;

  // Post-extraction red-flag re-scan incl. LLM-noticed phrases
  const matchedIds = catalog
    .filter((c) => extraction.conditions.some((e) => e.slug === c.slug))
    .map((c) => c.id);
  const postText = [text, ...extraction.redFlags].join(" ");
  const postMatches = await scanRedFlags(postText, matchedIds);
  if (postMatches.length > 0 || extraction.redFlags.length > 0) {
    const rule =
      postMatches[0] ??
      ({
        name: "LLM-detected concern",
        severity: "SEE_DOCTOR" as const,
        message:
          lang === "hi"
            ? "आपकी बात में कुछ ऐसा है जो डॉक्टर से जाँच करवाने लायक है। कृपया योग शुरू करने से पहले डॉक्टर से सलाह लें।"
            : "Something you mentioned deserves a doctor's opinion first. Please consult a doctor before starting any yoga practice for this.",
      });
    const flag = escalationPayload(rule, lang);
    await assistantMessage(flag.message, {
      redFlagFired: true,
      extractedJson: { type: "red_flag", severity: flag.severity, name: flag.name },
    });
    return NextResponse.json({
      outcome: "RED_FLAG",
      conversationId: conversation.id,
      redFlag: flag,
    });
  }

  // ---- 3. Confidence routing ----------------------------------------------
  const top = extraction.conditions[0];
  const supported = catalog.map((c) => ({
    slug: c.slug,
    name: lang === "hi" && c.nameHindi ? c.nameHindi : c.name,
  }));

  if (top && top.confidence >= DIRECT_MIN) {
    const condition = catalog.find((c) => c.slug === top.slug)!;
    const built = await buildProtocolCard(condition.id, profile, lang);
    if (built) {
      await db.conversation.update({
        where: { id: conversation.id },
        data: { conditionId: condition.id, protocolId: null, title: condition.name },
      });
      await assistantMessage(built.intro, {
        extractedJson: { ...built.card, extraction: extractedJson } as unknown as Prisma.InputJsonValue,
      });
      return NextResponse.json({
        outcome: "MATCHED",
        conversationId: conversation.id,
        conditionId: condition.id,
        intro: built.intro,
        card: built.card,
        language: extraction.language,
      });
    }
    // Condition matched but no published protocol yet
    const msg =
      lang === "hi"
        ? "हम आपकी स्थिति समझ गए, पर इसका रूटीन अभी समीक्षा में है। कृपया कुछ समय बाद फिर देखें।"
        : "We understood your concern, but its routine is still under review. Please check back soon.";
    await assistantMessage(msg, { extractedJson });
    return NextResponse.json({
      outcome: "NO_PROTOCOL",
      conversationId: conversation.id,
      message: msg,
    });
  }

  const clarifyOptions = extraction.conditions
    .filter((c) => c.confidence >= CLARIFY_MIN)
    .map((c) => supported.find((s) => s.slug === c.slug))
    .filter((s): s is NonNullable<typeof s> => !!s);

  if (clarifyOptions.length > 0) {
    await assistantMessage(t.clarify, {
      extractedJson: { type: "clarify", options: clarifyOptions, extraction: extractedJson } as unknown as Prisma.InputJsonValue,
    });
    return NextResponse.json({
      outcome: "CLARIFY",
      conversationId: conversation.id,
      prompt: t.clarify,
      options: clarifyOptions,
      language: extraction.language,
    });
  }

  const unsupportedMsg = `${t.unsupported}\n${supported.map((s) => `• ${s.name}`).join("\n")}\n${t.unsupportedFooter}`;
  await assistantMessage(unsupportedMsg, {
    extractedJson: { type: "unsupported", supported, extraction: extractedJson } as unknown as Prisma.InputJsonValue,
  });
  return NextResponse.json({
    outcome: "UNSUPPORTED",
    conversationId: conversation.id,
    prompt: t.unsupported,
    supported,
    footer: t.unsupportedFooter,
    language: extraction.language,
  });
}
