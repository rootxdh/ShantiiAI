import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env } from "@/lib/env";
import type {
  ConditionCatalogEntry,
  ExtractionResult,
  LlmProvider,
} from "./types";

// Claude extraction via structured outputs (output_config.format guarantees
// schema-valid JSON). The model maps user text to catalog slugs only — it
// never generates advice here.

const resultSchema = z.object({
  conditions: z
    .array(z.object({ slug: z.string(), confidence: z.number() }))
    .default([]),
  redFlags: z.array(z.string()).default([]),
  language: z.enum(["en", "hi", "hinglish"]).default("en"),
});

// Structured-outputs JSON schema (numeric range constraints are unsupported
// server-side; confidence is clamped client-side below).
const outputFormat = {
  type: "json_schema" as const,
  schema: {
    type: "object",
    properties: {
      conditions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            slug: { type: "string", description: "A slug from the catalog" },
            confidence: {
              type: "number",
              description: "0..1 — how certain the mapping is (1.0 = user named it explicitly)",
            },
          },
          required: ["slug", "confidence"],
          additionalProperties: false,
        },
        description: "Up to 3 catalog conditions the user's problem may map to, best first. Empty if nothing fits.",
      },
      redFlags: {
        type: "array",
        items: { type: "string" },
        description: "Verbatim phrases suggesting anything medically urgent (chest pain, numbness spreading, suicidal thoughts, pregnancy complications, injury from accident/fall, blood, fever). Empty if none.",
      },
      language: {
        type: "string",
        enum: ["en", "hi", "hinglish"],
        description: "Language the user wrote in (hinglish = Hindi words in Latin script)",
      },
    },
    required: ["conditions", "redFlags", "language"],
    additionalProperties: false,
  },
};

function buildSystemPrompt(catalog: ConditionCatalogEntry[]): string {
  const catalogLines = catalog
    .map((c) => `- slug: ${c.slug} | name: ${c.name} | typical phrasings: ${c.aliases.join(", ")}`)
    .join("\n");
  return [
    "You extract structured intent from a health-related message written in English, Hindi, or Hinglish, for a yoga-therapy app.",
    "Map the user's problem to condition slugs from the catalog below. Use ONLY slugs from the catalog; never invent slugs.",
    "You do NOT give advice of any kind — you only classify.",
    "",
    "Condition catalog:",
    catalogLines,
  ].join("\n");
}

const globalForAnthropic = globalThis as unknown as { anthropic?: Anthropic };
function getClient(): Anthropic {
  globalForAnthropic.anthropic ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  return globalForAnthropic.anthropic;
}

export const anthropicProvider: LlmProvider = {
  name: "anthropic",
  async extractIntent(userText, catalog): Promise<ExtractionResult> {
    const response = await getClient().messages.create({
      model: env.ANTHROPIC_MODEL,
      max_tokens: 4000,
      output_config: { format: outputFormat, effort: "low" },
      system: buildSystemPrompt(catalog),
      messages: [{ role: "user", content: userText }],
    });

    if (response.stop_reason === "refusal") {
      // Treat like "no mapping found" — red-flag rules run separately in code
      return { conditions: [], redFlags: [], language: "en" };
    }

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      // DPDP: never log the user text
      throw new Error("Claude extraction: no text block in response");
    }

    const parsed = resultSchema.safeParse(JSON.parse(textBlock.text));
    if (!parsed.success) throw new Error("Claude extraction: malformed JSON shape");

    const valid = new Set(catalog.map((c) => c.slug));
    return {
      ...parsed.data,
      conditions: parsed.data.conditions
        .filter((c) => valid.has(c.slug))
        .map((c) => ({ ...c, confidence: Math.min(1, Math.max(0, c.confidence)) }))
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3),
    };
  },
};
