import { ContentStatus, ExperienceLevel, type HealthProfile } from "@prisma/client";
import { db } from "@/lib/db";
import { embedText, toVectorLiteral } from "@/lib/embeddings";
import { filterAsanas } from "@/lib/filter-asanas";

// Retrieval for grounded generation. Two safety rules enforced here:
//  - only PUBLISHED content is ever returned (grounding rule 3)
//  - chunks derived from an asana the user is contraindicated against are
//    dropped programmatically before they can reach any LLM prompt (rule 1)

export type RetrievedChunk = {
  id: string;
  source: string;
  content: string;
  similarity: number;
};

export async function retrieveChunks(
  conditionId: string,
  query: string,
  allowedAsanaIds: Set<string>,
  k = 6
): Promise<RetrievedChunk[]> {
  const embedding = await embedText(query);
  const rows = await db.$queryRaw<RetrievedChunk[]>`
    SELECT id, source, content, 1 - (embedding <=> ${toVectorLiteral(embedding)}::vector) AS similarity
    FROM "KnowledgeChunk"
    WHERE "conditionId" = ${conditionId}
      AND status = 'PUBLISHED'::"ContentStatus"
      AND embedding IS NOT NULL
    ORDER BY embedding <=> ${toVectorLiteral(embedding)}::vector
    LIMIT ${k * 2}
  `;

  // SAFETY: drop asana-derived chunks for excluded asanas, then trim to k
  return rows
    .filter((r) => {
      if (!r.source.startsWith("asana:")) return true;
      return allowedAsanaIds.has(r.source.slice("asana:".length));
    })
    .slice(0, k);
}

export type ProtocolForUser = {
  protocol: {
    id: string;
    title: string;
    overview: string;
    durationMins: number;
    frequency: string;
    expectedTimeline: string | null;
    precautions: string;
    level: ExperienceLevel;
  };
  steps: {
    order: number;
    durationSec: number | null;
    reps: number | null;
    modification: string | null;
    asana: {
      id: string;
      slug: string;
      name: string;
      englishName: string | null;
      hindiName: string | null;
      category: string;
      instructions: string;
      breathingCues: string | null;
      imageUrl: string | null;
    };
  }[];
  excludedCount: number;
  excludedReasons: { asanaName: string; note: string | null }[];
  allowedAsanaIds: Set<string>;
};

// The vetted protocol for a condition, with contraindicated asanas removed
// programmatically for this user's profile.
export async function getProtocolForUser(
  conditionId: string,
  profile: HealthProfile
): Promise<ProtocolForUser | null> {
  // Prefer the user's level; fall back toward BEGINNER
  const levelPreference: ExperienceLevel[] =
    profile.experienceLevel === "ADVANCED"
      ? ["ADVANCED", "INTERMEDIATE", "BEGINNER"]
      : profile.experienceLevel === "INTERMEDIATE"
        ? ["INTERMEDIATE", "BEGINNER"]
        : ["BEGINNER"];

  let protocol = null;
  for (const level of levelPreference) {
    protocol = await db.protocol.findFirst({
      where: { conditionId, level, status: ContentStatus.PUBLISHED },
      orderBy: { version: "desc" },
      include: {
        steps: {
          orderBy: { order: "asc" },
          include: { asana: { include: { contraindications: true } } },
        },
      },
    });
    if (protocol) break;
  }
  if (!protocol) return null;

  const publishedSteps = protocol.steps.filter(
    (s) => s.asana.status === ContentStatus.PUBLISHED
  );
  const { allowed, excluded } = filterAsanas(
    profile,
    publishedSteps.map((s) => s.asana)
  );
  const allowedIds = new Set(allowed.map((a) => a.id));

  return {
    protocol: {
      id: protocol.id,
      title: protocol.title,
      overview: protocol.overview,
      durationMins: protocol.durationMins,
      frequency: protocol.frequency,
      expectedTimeline: protocol.expectedTimeline,
      precautions: protocol.precautions,
      level: protocol.level,
    },
    steps: publishedSteps
      .filter((s) => allowedIds.has(s.asanaId))
      .map((s) => ({
        order: s.order,
        durationSec: s.durationSec,
        reps: s.reps,
        modification: s.modification,
        asana: {
          id: s.asana.id,
          slug: s.asana.slug,
          name: s.asana.name,
          englishName: s.asana.englishName,
          hindiName: s.asana.hindiName,
          category: s.asana.category,
          instructions: s.asana.instructions,
          breathingCues: s.asana.breathingCues,
          imageUrl: s.asana.imageUrl,
        },
      })),
    excludedCount: excluded.length,
    excludedReasons: excluded.map((e) => {
      const step = publishedSteps.find((s) => s.asanaId === e.asana.id);
      return {
        asanaName: step?.asana.name ?? "an asana",
        note: e.reasons[0]?.note ?? null,
      };
    }),
    allowedAsanaIds: allowedIds,
  };
}
