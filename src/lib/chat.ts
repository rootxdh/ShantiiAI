import type { HealthProfile } from "@prisma/client";
import { db } from "@/lib/db";
import { getProtocolForUser } from "@/lib/retrieval";
import { getDictionary, type Lang } from "@/i18n/dictionaries";

// Shared chat helpers: profile lookup + the vetted protocol card payload.
// The card is served VERBATIM from the database (no LLM involvement) — the
// conversational layer only wraps it.

export async function getProfile(userId: string): Promise<HealthProfile | null> {
  return db.healthProfile.findUnique({ where: { userId } });
}

export type ProtocolCard = {
  type: "protocol_card";
  condition: { id: string; slug: string; name: string };
  protocol: {
    title: string;
    overview: string;
    durationMins: number;
    frequency: string;
    expectedTimeline: string | null;
    precautions: string;
    level: string;
  };
  steps: {
    order: number;
    name: string;
    englishName: string | null;
    hindiName: string | null;
    category: string;
    durationSec: number | null;
    reps: number | null;
    modification: string | null;
    instructions: string;
    breathingCues: string | null;
  }[];
  excludedCount: number;
};

export async function buildProtocolCard(
  conditionId: string,
  profile: HealthProfile,
  lang: Lang
): Promise<{ card: ProtocolCard; intro: string; allowedAsanaIds: Set<string> } | null> {
  const condition = await db.condition.findUnique({
    where: { id: conditionId },
    select: { id: true, slug: true, name: true, nameHindi: true },
  });
  if (!condition) return null;

  const result = await getProtocolForUser(conditionId, profile);
  if (!result) return null;

  const t = getDictionary(lang).chat;
  const intro =
    t.protocolIntro +
    (result.excludedCount > 0 ? `\n\n${t.excludedNote(result.excludedCount)}` : "");

  return {
    card: {
      type: "protocol_card",
      condition: {
        id: condition.id,
        slug: condition.slug,
        name: lang === "hi" && condition.nameHindi ? condition.nameHindi : condition.name,
      },
      protocol: result.protocol,
      steps: result.steps.map((s) => ({
        order: s.order,
        name: s.asana.name,
        englishName: s.asana.englishName,
        hindiName: s.asana.hindiName,
        category: s.asana.category,
        durationSec: s.durationSec,
        reps: s.reps,
        modification: s.modification,
        instructions: s.asana.instructions,
        breathingCues: s.asana.breathingCues,
      })),
      excludedCount: result.excludedCount,
    },
    intro,
    allowedAsanaIds: result.allowedAsanaIds,
  };
}
