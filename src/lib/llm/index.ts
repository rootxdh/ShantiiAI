import { env } from "@/lib/env";
import { anthropicProvider } from "./anthropic";
import { mockProvider } from "./mock";
import { openaiProvider } from "./openai";
import type { LlmProvider } from "./types";

export function getLlmProvider(): LlmProvider {
  switch (env.LLM_PROVIDER) {
    case "mock":
      return mockProvider;
    case "openai":
      return openaiProvider;
    case "anthropic":
      return anthropicProvider;
  }
  if (env.ANTHROPIC_API_KEY) return anthropicProvider;
  if (env.OPENAI_API_KEY) return openaiProvider;
  return mockProvider;
}

export * from "./types";
