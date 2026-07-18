// Manual fallback / initial backfill: chunk + embed every PUBLISHED condition.
// Usage: pnpm ingest:all
import { ingestAllPublished } from "@/lib/ingestion";

ingestAllPublished()
  .then((result) => {
    console.log("Ingested chunks per condition:", result);
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
