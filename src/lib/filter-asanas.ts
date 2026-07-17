import {
  AgeBand,
  ContraindicationFlag,
  HealthProfile,
  InjuryArea,
} from "@prisma/client";

// SAFETY-CRITICAL (CLAUDE.md rule 1): contraindication filtering is a pure
// TypeScript function. Filtered-out asanas must never reach the LLM prompt
// or the user. No LLM involvement, ever.

const INJURY_TO_FLAG: Record<InjuryArea, ContraindicationFlag> = {
  NECK: "NECK_INJURY",
  SHOULDER: "SHOULDER_INJURY",
  LOWER_BACK: "LOWER_BACK_INJURY",
  KNEE: "KNEE_INJURY",
  WRIST: "WRIST_INJURY",
  HIP: "HIP_INJURY",
  ANKLE: "ANKLE_INJURY",
};

export type ProfileFlags = Pick<
  HealthProfile,
  | "isPregnant"
  | "pregnancyTrimester"
  | "hasHypertension"
  | "hasHeartCondition"
  | "hasGlaucoma"
  | "recentSurgery"
  | "injuries"
  | "ageBand"
>;

// Derive the set of contraindication flags active for a user profile.
export function profileToFlags(profile: ProfileFlags): Set<ContraindicationFlag> {
  const flags = new Set<ContraindicationFlag>();
  if (profile.isPregnant) {
    flags.add("PREGNANCY");
    if (profile.pregnancyTrimester === 1) flags.add("PREGNANCY_T1");
    if (profile.pregnancyTrimester === 2) flags.add("PREGNANCY_T2");
    if (profile.pregnancyTrimester === 3) flags.add("PREGNANCY_T3");
  }
  if (profile.hasHypertension) flags.add("HYPERTENSION");
  if (profile.hasHeartCondition) flags.add("HEART_CONDITION");
  if (profile.hasGlaucoma) flags.add("GLAUCOMA");
  if (profile.recentSurgery) flags.add("RECENT_SURGERY");
  if (profile.ageBand === AgeBand.ABOVE_60) flags.add("ELDERLY");
  for (const injury of profile.injuries) flags.add(INJURY_TO_FLAG[injury]);
  return flags;
}

export type FilterableAsana = {
  id: string;
  contraindications: { flag: ContraindicationFlag; note: string | null }[];
};

export type FilterResult<T extends FilterableAsana> = {
  allowed: T[];
  excluded: { asana: T; reasons: { flag: ContraindicationFlag; note: string | null }[] }[];
};

export function filterAsanas<T extends FilterableAsana>(
  profile: ProfileFlags,
  asanas: T[]
): FilterResult<T> {
  const active = profileToFlags(profile);
  const allowed: T[] = [];
  const excluded: FilterResult<T>["excluded"] = [];

  for (const asana of asanas) {
    const reasons = asana.contraindications.filter((c) => active.has(c.flag));
    if (reasons.length > 0) {
      excluded.push({ asana, reasons });
    } else {
      allowed.push(asana);
    }
  }
  return { allowed, excluded };
}
