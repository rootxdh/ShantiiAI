import type { ExtractionResult, LlmProvider } from "./types";

// Keyword-based extractor for dev without an API key: scores conditions by
// alias/name overlap with the user text. Good enough to drive the pipeline;
// never used for safety decisions (red-flag rules run separately in code).

const DEVANAGARI = /[ऀ-ॿ]/;
const HINGLISH_HINTS = [
  "dard", "nahi", "hai", "mein", "nind", "neend", "kamar", "bahut", "raat",
  "tanav", "chinta", "pet", "sir",
];

function detectLanguage(text: string): ExtractionResult["language"] {
  if (DEVANAGARI.test(text)) return "hi";
  const lower = text.toLowerCase();
  return HINGLISH_HINTS.some((w) => lower.includes(w)) ? "hinglish" : "en";
}

export const mockProvider: LlmProvider = {
  name: "mock",
  async extractIntent(userText, catalog): Promise<ExtractionResult> {
    const text = userText.toLowerCase();
    const scored = catalog
      .map((c) => {
        let score = 0;
        for (const alias of [c.name, ...c.aliases]) {
          const a = alias.toLowerCase();
          if (a.length >= 3 && text.includes(a)) {
            // full alias hit is a strong signal; longer aliases score higher
            score = Math.max(score, Math.min(0.9, 0.6 + a.length / 40));
          } else {
            // partial: individual words of multi-word aliases
            const words = a.split(/\s+/).filter((w) => w.length >= 4);
            const hits = words.filter((w) => text.includes(w)).length;
            if (words.length > 0 && hits > 0) {
              score = Math.max(score, 0.25 + (0.3 * hits) / words.length);
            }
          }
        }
        return { slug: c.slug, confidence: Math.round(score * 100) / 100 };
      })
      .filter((c) => c.confidence > 0)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);

    return { conditions: scored, redFlags: [], language: detectLanguage(userText) };
  },
};
