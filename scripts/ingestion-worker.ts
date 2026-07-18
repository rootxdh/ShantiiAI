// BullMQ worker: consumes ingestion jobs enqueued when content is published.
// Run alongside the dev server: pnpm worker
import { Worker } from "bullmq";
import { INGESTION_QUEUE, redisConnection, type IngestionJob } from "@/lib/queues";
import { ingestCondition } from "@/lib/ingestion";

const worker = new Worker<IngestionJob>(
  INGESTION_QUEUE,
  async (job) => {
    const count = await ingestCondition(job.data.conditionId);
    console.log(`[ingestion] condition ${job.data.conditionId}: ${count} chunk(s)`);
    return count;
  },
  { connection: redisConnection(), concurrency: 2 }
);

worker.on("failed", (job, err) => {
  console.error(`[ingestion] job ${job?.id} failed: ${err.message}`);
});

console.log("[ingestion] worker started, waiting for jobs…");

process.on("SIGINT", () => void worker.close().then(() => process.exit(0)));
process.on("SIGTERM", () => void worker.close().then(() => process.exit(0)));
