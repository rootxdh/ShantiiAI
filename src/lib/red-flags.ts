import { RedFlagSeverity } from "@prisma/client";
import { db } from "@/lib/db";

// SAFETY-CRITICAL (CLAUDE.md rule 2): the red-flag check runs BEFORE any
// advice generation. Pattern matching is pure and testable; the DB wrapper
// loads active rules (global + optionally condition-scoped).

export type RedFlagRuleLike = {
  id: string;
  name: string;
  patterns: string[];
  message: string;
  severity: RedFlagSeverity;
};

const SEVERITY_RANK: Record<RedFlagSeverity, number> = {
  SEE_DOCTOR: 1,
  URGENT: 2,
  BLOCK_ADVICE: 3,
};

// Case-insensitive substring match over normalized whitespace.
export function matchRedFlags<T extends RedFlagRuleLike>(
  text: string,
  rules: T[]
): T[] {
  const haystack = text.toLowerCase().replace(/\s+/g, " ");
  return rules
    .filter((rule) =>
      rule.patterns.some((p) => haystack.includes(p.toLowerCase().trim()))
    )
    .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
}

export function highestSeverity(
  matches: RedFlagRuleLike[]
): RedFlagSeverity | null {
  return matches.length > 0 ? matches[0].severity : null;
}

// Load active rules and scan. Global rules always apply; pass conditionIds to
// include condition-scoped rules too.
export async function scanRedFlags(text: string, conditionIds: string[] = []) {
  const rules = await db.redFlagRule.findMany({
    where: {
      active: true,
      OR: [{ conditionId: null }, { conditionId: { in: conditionIds } }],
    },
    select: { id: true, name: true, patterns: true, message: true, severity: true },
  });
  return matchRedFlags(text, rules);
}
