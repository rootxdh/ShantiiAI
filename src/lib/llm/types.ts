// Contract every LLM provider implements. The LLM only ever extracts
// structured intent — safety decisions and content selection stay in code.

export type ExtractedCondition = {
  slug: string;
  confidence: number; // 0..1
};

export type ExtractionResult = {
  conditions: ExtractedCondition[]; // best first
  redFlags: string[]; // free-text phrases the model flagged as concerning
  language: "en" | "hi" | "hinglish";
};

export type ConditionCatalogEntry = {
  slug: string;
  name: string;
  aliases: string[];
  description: string;
};

export interface LlmProvider {
  readonly name: string;
  extractIntent(
    userText: string,
    catalog: ConditionCatalogEntry[]
  ): Promise<ExtractionResult>;
}
