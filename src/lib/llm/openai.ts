import { z } from "zod";
import { env } from "@/lib/env";
import type {
  ConditionCatalogEntry,
  ExtractionResult,
  LlmProvider,
} from "./types";

// Plain fetch against the Chat Completions API (JSON mode) — no SDK dep.
// The model maps user text to catalog slugs; it never generates advice here.

const responseSchema = z.object({
  conditions: z
    .array(
      z.object({
        slug: z.string(),
        confidence: z.number().min(0).max(1),
      })
    )
    .default([]),
  redFlags: z.array(z.string()).default([]),
  language: z.enum(["en", "hi", "hinglish"]).default("en"),
});

function buildSystemPrompt(catalog: ConditionCatalogEntry[]): string {
  const catalogLines = catalog
    .map((c) => `- slug: ${c.slug} | name: ${c.name} | typical phrasings: ${c.aliases.join(", ")}`)
    .join("\n");
  return [
    "You extract structured intent from a health-related message written in English, Hindi, or Hinglish.",
    "Return ONLY a JSON object with this exact shape:",
    '{"conditions":[{"slug":"<catalog slug>","confidence":<0..1>}],"redFlags":["<verbatim concerning phrase>"],"language":"en"|"hi"|"hinglish"}',
    "",
    "Rules:",
    "- conditions: up to 3 catalog entries the user's problem may map to, best first. Use ONLY slugs from the catalog below. Empty array if nothing fits.",
    "- confidence: how certain YOU are of the mapping (1.0 = user named it explicitly).",
    "- redFlags: verbatim phrases suggesting anything medically urgent or serious (chest pain, numbness spreading, suicidal thoughts, pregnancy complications, injury from accident/fall, blood, fever). Empty array if none.",
    "- language: the language the user wrote in (hinglish = Hindi words in Latin script).",
    "- You do NOT give advice, and you never invent slugs.",
    "",
    "Condition catalog:",
    catalogLines,
  ].join("\n");
}

export const openaiProvider: LlmProvider = {
  name: "openai",
  async extractIntent(userText, catalog): Promise<ExtractionResult> {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        temperature: 0,
        max_tokens: 300,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildSystemPrompt(catalog) },
          { role: "user", content: userText },
        ],
      }),
    });

    if (!res.ok) {
      // DPDP: never log the user text — status only
      throw new Error(`OpenAI extraction failed: HTTP ${res.status}`);
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content;
    const parsed = responseSchema.safeParse(JSON.parse(raw ?? "{}"));
    if (!parsed.success) throw new Error("OpenAI extraction: malformed JSON shape");

    // Drop any slug the model invented despite instructions
    const valid = new Set(catalog.map((c) => c.slug));
    return {
      ...parsed.data,
      conditions: parsed.data.conditions
        .filter((c) => valid.has(c.slug))
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3),
    };
  },
};
