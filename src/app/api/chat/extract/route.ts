import { NextResponse } from "next/server";
import { z } from "zod";
import { ContentStatus, RedFlagSeverity } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getLlmProvider } from "@/lib/llm";
import { scanRedFlags } from "@/lib/red-flags";
import { getDictionary, type Lang } from "@/i18n/dictionaries";

// Pipeline step 1 of the chat flow (SAFETY: red flags run BEFORE anything
// else; extraction only classifies — no advice is generated here).
//
// Confidence routing (CEO decision 2026-07-17):
//   >= 0.7  MATCHED      — proceed with top condition
//   >= 0.35 CLARIFY      — ask user to pick from closest matches
//   else    UNSUPPORTED  — "not covered yet" + supported list

const DIRECT_MIN = 0.7;
const CLARIFY_MIN = 0.35;

const bodySchema = z.object({
  text: z.string().min(1).max(2000),
});

function escalationPayload(
  rule: { name: string; message: string; severity: RedFlagSeverity },
  lang: Lang
) {
  const t = getDictionary(lang).escalation;
  const prefix =
    rule.severity === "BLOCK_ADVICE"
      ? t.blockPrefix
      : rule.severity === "URGENT"
        ? t.urgentPrefix
        : t.seeDoctorPrefix;
  return {
    severity: rule.severity,
    name: rule.name,
    message: `${prefix}\n\n${rule.message}\n\n${
      rule.severity === "SEE_DOCTOR" ? `${t.seeDoctorSuffix}\n\n` : ""
    }${t.disclaimer}`,
  };
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const { text } = parsed.data;

  // ---- 1. Programmatic red-flag scan (before any LLM call) ----------------
  const preMatches = await scanRedFlags(text);
  if (preMatches.length > 0 && preMatches[0].severity === "BLOCK_ADVICE") {
    // Highest severity: stop immediately, no extraction at all
    return NextResponse.json({
      outcome: "RED_FLAG",
      redFlag: escalationPayload(preMatches[0], "en"),
      language: "en",
    });
  }

  // ---- 2. LLM extraction (classification only) ----------------------------
  // Grounding rule: the catalog exposed to the LLM is PUBLISHED conditions only
  const catalog = await db.condition.findMany({
    where: { status: ContentStatus.PUBLISHED },
    select: { slug: true, name: true, nameHindi: true, aliases: true, description: true },
  });

  const provider = getLlmProvider();
  const extraction = await provider.extractIntent(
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

  // ---- 3. Re-check red flags with LLM-detected phrases + condition scope --
  const matchedSlugs = extraction.conditions.map((c) => c.slug);
  const conditionIds = catalog.length
    ? (
        await db.condition.findMany({
          where: { slug: { in: matchedSlugs } },
          select: { id: true },
        })
      ).map((c) => c.id)
    : [];
  const llmPhrases = extraction.redFlags.join(" ");
  const postMatches = [
    ...(await scanRedFlags(text, conditionIds)),
    ...(llmPhrases ? await scanRedFlags(llmPhrases, conditionIds) : []),
  ];
  // If the LLM reported red-flag phrases that no rule matched, still escalate
  // conservatively as SEE_DOCTOR — programmatic rules remain the authority
  // for severity, but LLM-noticed concerns are never silently dropped.
  const uniqueMatches = Array.from(
    new Map(postMatches.map((m) => [m.id, m])).values()
  );

  if (uniqueMatches.length > 0) {
    const top = uniqueMatches.sort(
      (a, b) =>
        ["SEE_DOCTOR", "URGENT", "BLOCK_ADVICE"].indexOf(b.severity) -
        ["SEE_DOCTOR", "URGENT", "BLOCK_ADVICE"].indexOf(a.severity)
    )[0];
    return NextResponse.json({
      outcome: "RED_FLAG",
      redFlag: escalationPayload(top, lang),
      language: extraction.language,
      extraction,
    });
  }
  if (extraction.redFlags.length > 0) {
    const generic = {
      name: "LLM-detected concern",
      severity: "SEE_DOCTOR" as const,
      message:
        lang === "hi"
          ? "आपकी बात में कुछ ऐसा है जो डॉक्टर से जाँच करवाने लायक है। कृपया योग शुरू करने से पहले डॉक्टर से सलाह लें।"
          : "Something you mentioned deserves a doctor's opinion first. Please consult a doctor before starting any yoga practice for this.",
    };
    return NextResponse.json({
      outcome: "RED_FLAG",
      redFlag: escalationPayload(generic, lang),
      language: extraction.language,
      extraction,
    });
  }

  // ---- 4. Confidence routing ----------------------------------------------
  const supported = catalog.map((c) => ({
    slug: c.slug,
    name: lang === "hi" && c.nameHindi ? c.nameHindi : c.name,
  }));

  const top = extraction.conditions[0];
  if (top && top.confidence >= DIRECT_MIN) {
    const condition = catalog.find((c) => c.slug === top.slug)!;
    return NextResponse.json({
      outcome: "MATCHED",
      condition: {
        slug: condition.slug,
        name: lang === "hi" && condition.nameHindi ? condition.nameHindi : condition.name,
      },
      confidence: top.confidence,
      language: extraction.language,
      extraction,
    });
  }

  const clarifyOptions = extraction.conditions
    .filter((c) => c.confidence >= CLARIFY_MIN)
    .map((c) => supported.find((s) => s.slug === c.slug))
    .filter((s): s is NonNullable<typeof s> => !!s);

  if (clarifyOptions.length > 0) {
    return NextResponse.json({
      outcome: "CLARIFY",
      prompt: t.clarify,
      options: clarifyOptions,
      language: extraction.language,
      extraction,
    });
  }

  return NextResponse.json({
    outcome: "UNSUPPORTED",
    prompt: t.unsupported,
    supported,
    footer: t.unsupportedFooter,
    language: extraction.language,
    extraction,
  });
}
