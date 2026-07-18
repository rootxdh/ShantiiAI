import { Queue } from "bullmq";
import { env } from "@/lib/env";

export const INGESTION_QUEUE = "ingestion";

export type IngestionJob = { conditionId: string };

function redisConnection() {
  const url = new URL(env.REDIS_URL);
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    password: url.password || undefined,
    // Upstash/managed Redis use rediss:// (TLS)
    ...(url.protocol === "rediss:" ? { tls: {} } : {}),
  };
}

const globalForQueues = globalThis as unknown as { ingestionQueue?: Queue<IngestionJob> };

export function getIngestionQueue(): Queue<IngestionJob> {
  globalForQueues.ingestionQueue ??= new Queue<IngestionJob>(INGESTION_QUEUE, {
    connection: redisConnection(),
  });
  return globalForQueues.ingestionQueue;
}

// Fire-and-forget from request handlers: content publishing must not fail
// because the queue is down; the ingest-all script is the manual fallback.
export async function enqueueIngestion(conditionId: string): Promise<void> {
  try {
    await getIngestionQueue().add(
      "ingest-condition",
      { conditionId },
      { removeOnComplete: 100, removeOnFail: 100 }
    );
  } catch {
    console.warn(`[ingestion] enqueue failed for condition ${conditionId} — run pnpm ingest:all`);
  }
}

export { redisConnection };
