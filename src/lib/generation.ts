import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/lib/env";
import type { RetrievedChunk } from "@/lib/retrieval";

// Grounded follow-up generation. SAFETY (CLAUDE.md rules 3 + 6): the prompt
// contains ONLY retrieved PUBLISHED chunks (already asana-filtered upstream);
// the model must answer solely from them and use supportive language.

export type GroundedResult = {
  stream: ReadableStream<Uint8Array>;
  // Resolves after the stream ends
  final: Promise<{ text: string; tokensIn: number | null; tokensOut: number | null }>;
};

function buildSystemPrompt(
  conditionName: string,
  chunks: RetrievedChunk[],
  language: string
): string {
  const content = chunks
    .map((c, i) => `[${i + 1}] (${c.source})\n${c.content}`)
    .join("\n\n");
  return [
    `You are ShantiiAI, a warm, careful yoga-therapy assistant. The user is following a therapist-vetted routine for: ${conditionName}.`,
    "",
    "STRICT RULES:",
    "- Answer ONLY from the vetted content below. If the answer is not in it, say you don't have vetted guidance on that and suggest asking a yoga therapist or doctor — never answer from general knowledge.",
    "- Never claim yoga treats, cures, or heals anything. Use words like 'supports', 'complements', 'may help with'.",
    "- Include relevant precautions from the content when they apply to the question.",
    "- Never recommend practices that are not in the content below.",
    "- If the user mentions any new symptom that sounds serious, advise seeing a doctor.",
    language === "hi"
      ? "- Reply in simple, warm Hindi (Devanagari script), like a caring yoga teacher speaking to a beginner. Keep yoga terms (asana names) as they are. Avoid heavy Sanskritized words — use everyday Hindi."
      : language === "hinglish"
        ? "- Reply in natural Hinglish — conversational Hindi written in Latin script, the way a friendly Indian yoga instructor texts. Mix common English words naturally (breath, stretch, slowly). Never switch to full formal English or full Devanagari."
        : "- Reply in warm, simple English (Indian context — okay to keep asana names in Sanskrit).",
    "- Keep answers short and practical (under 150 words).",
    "",
    "VETTED CONTENT:",
    content,
  ].join("\n");
}

const globalForAnthropic = globalThis as unknown as { anthropicGen?: Anthropic };

export function generateGroundedAnswer(
  conditionName: string,
  chunks: RetrievedChunk[],
  userQuestion: string,
  language: string,
  history: { role: "user" | "assistant"; content: string }[] = []
): GroundedResult {
  if (!env.ANTHROPIC_API_KEY) {
    // Mock fallback (dev without key): serve the top chunk verbatim
    const text =
      chunks.length > 0
        ? `From your vetted routine:\n\n${chunks[0].content}\n\n(Practice support only — not medical advice.)`
        : "We don't have vetted guidance on that yet. Please ask your yoga therapist or doctor.";
    const encoder = new TextEncoder();
    return {
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(text));
          controller.close();
        },
      }),
      final: Promise.resolve({ text, tokensIn: null, tokensOut: null }),
    };
  }

  globalForAnthropic.anthropicGen ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const client = globalForAnthropic.anthropicGen;

  const messageStream = client.messages.stream({
    model: env.ANTHROPIC_MODEL,
    max_tokens: 1024,
    output_config: { effort: "low" },
    system: buildSystemPrompt(conditionName, chunks, language),
    messages: [
      ...history.slice(-6),
      { role: "user" as const, content: userQuestion },
    ],
  });

  const encoder = new TextEncoder();
  let resolveFinal!: (v: { text: string; tokensIn: number | null; tokensOut: number | null }) => void;
  let rejectFinal!: (e: unknown) => void;
  const final = new Promise<{ text: string; tokensIn: number | null; tokensOut: number | null }>(
    (res, rej) => {
      resolveFinal = res;
      rejectFinal = rej;
    }
  );

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        messageStream.on("text", (delta) => {
          controller.enqueue(encoder.encode(delta));
        });
        const message = await messageStream.finalMessage();
        const text = message.content
          .filter((b) => b.type === "text")
          .map((b) => ("text" in b ? b.text : ""))
          .join("");
        resolveFinal({
          text,
          tokensIn: message.usage.input_tokens ?? null,
          tokensOut: message.usage.output_tokens ?? null,
        });
        controller.close();
      } catch (e) {
        rejectFinal(e);
        controller.error(e);
      }
    },
  });

  return { stream, final };
}
