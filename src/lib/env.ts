import { z } from "zod";

// Server-side environment variables, validated once at first import.
// Vars for later milestones (auth, billing, media) are optional here and
// tightened to required when their feature ships.
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  // Core
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  // Deployment knobs
  // OTP_MOCK=true keeps the fixed-code OTP in production (STAGING ONLY —
  // anyone can log in; remove before public launch)
  OTP_MOCK: z.enum(["true", "false"]).optional(),
  // INGEST_INLINE=true runs chunking+embedding inside the publish request
  // (serverless-friendly; no BullMQ worker needed at small content scale)
  INGEST_INLINE: z.enum(["true", "false"]).optional(),

  // LLM provider (M4+) — Anthropic primary; mock keyword extractor when no key
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-5"),
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  LLM_PROVIDER: z.enum(["anthropic", "openai", "mock"]).optional(),

  // Auth.js (M2+)
  AUTH_SECRET: z.string().min(1).optional(),
  AUTH_URL: z.string().url().optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),

  // Razorpay (M7+)
  RAZORPAY_KEY_ID: z.string().min(1).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(1).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1).optional(),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  return parsed.data;
}

export const env = loadEnv();
