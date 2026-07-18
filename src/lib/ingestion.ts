import { randomUUID } from "node:crypto";
import { ContentStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { embedTexts, toVectorLiteral } from "@/lib/embeddings";

// Published content → chunks → embeddings → KnowledgeChunk rows.
// SAFETY: only PUBLISHED content is ever chunked (grounding rule 3). Chunks
// derived from a specific asana carry source "asana:<asanaId>" so retrieval
// can programmatically drop them for users contraindicated against that asana.

type Chunk = { source: string; content: string };

function buildChunks(condition: {
  name: string;
  description: string;
  protocols: {
    title: string;
    overview: string;
    durationMins: number;
    frequency: string;
    expectedTimeline: string | null;
    precautions: string;
    level: string;
    steps: {
      order: number;
      durationSec: number | null;
      reps: number | null;
      modification: string | null;
      asana: {
        id: string;
        name: string;
        englishName: string | null;
        instructions: string;
        breathingCues: string | null;
        status: ContentStatus;
      };
    }[];
  }[];
}): Chunk[] {
  const chunks: Chunk[] = [
    {
      source: "condition",
      content: `${condition.name}: ${condition.description}`,
    },
  ];

  for (const protocol of condition.protocols) {
    chunks.push({
      source: "protocol",
      content:
        `${protocol.title} (${protocol.level.toLowerCase()} level): ${protocol.overview} ` +
        `Practice ${protocol.frequency}, about ${protocol.durationMins} minutes per session.` +
        (protocol.expectedTimeline ? ` ${protocol.expectedTimeline}` : ""),
    });
    chunks.push({
      source: "protocol:precautions",
      content: `Precautions for ${protocol.title}: ${protocol.precautions}`,
    });
    for (const step of protocol.steps) {
      if (step.asana.status !== ContentStatus.PUBLISHED) continue;
      const name = step.asana.englishName
        ? `${step.asana.name} (${step.asana.englishName})`
        : step.asana.name;
      const duration = step.durationSec
        ? ` Practice for about ${Math.round(step.durationSec / 60) || 1} minute(s)${step.reps ? `, ${step.reps} repetitions` : ""}.`
        : "";
      chunks.push({
        source: `asana:${step.asana.id}`,
        content:
          `Step ${step.order} of ${protocol.title} — ${name}. ${step.asana.instructions}` +
          (step.asana.breathingCues ? ` Breathing: ${step.asana.breathingCues}` : "") +
          duration +
          (step.modification ? ` Modification: ${step.modification}` : ""),
      });
    }
  }
  return chunks;
}

// Re-ingest one condition: replace its chunks wholesale. Only PUBLISHED
// conditions produce chunks; anything else just clears existing ones.
export async function ingestCondition(conditionId: string): Promise<number> {
  const condition = await db.condition.findUnique({
    where: { id: conditionId },
    include: {
      protocols: {
        where: { status: ContentStatus.PUBLISHED },
        include: {
          steps: { orderBy: { order: "asc" }, include: { asana: true } },
        },
      },
    },
  });

  await db.knowledgeChunk.deleteMany({ where: { conditionId } });
  if (!condition || condition.status !== ContentStatus.PUBLISHED) return 0;

  const chunks = buildChunks(condition);
  const embeddings = await embedTexts(chunks.map((c) => c.content));

  for (let i = 0; i < chunks.length; i++) {
    await db.$executeRaw`
      INSERT INTO "KnowledgeChunk" (id, "conditionId", source, content, language, embedding, status, "createdAt")
      VALUES (${randomUUID()}, ${conditionId}, ${chunks[i].source}, ${chunks[i].content}, 'en',
              ${toVectorLiteral(embeddings[i])}::vector, ${ContentStatus.PUBLISHED}::"ContentStatus", now())
    `;
  }
  return chunks.length;
}

export async function ingestAllPublished(): Promise<Prisma.JsonObject> {
  const conditions = await db.condition.findMany({
    where: { status: ContentStatus.PUBLISHED },
    select: { id: true, slug: true },
  });
  const result: Record<string, number> = {};
  for (const c of conditions) {
    result[c.slug] = await ingestCondition(c.id);
  }
  return result;
}
