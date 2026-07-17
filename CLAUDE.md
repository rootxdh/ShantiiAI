# Yoga Therapy AI — CLAUDE.md

B2C AI yoga therapy chatbot for Indian users. Users describe a health problem
(free text, English/Hindi/Hinglish); the app maps it to a vetted condition
protocol and serves it conversationally with strict safety guardrails.

**This is NOT an LLM wrapper.** The intelligence lives in the database
(vetted protocols, structured contraindications). The LLM only (a) extracts
user intent to structured JSON, and (b) presents retrieved, vetted content
conversationally.

## Stack

- Next.js 14 (App Router, TypeScript), Tailwind + shadcn/ui
- Prisma + PostgreSQL + pgvector (schema: `prisma/schema.prisma`)
- Redis + BullMQ (ingestion pipeline, reminders)
- LLM via provider abstraction (`src/lib/llm/`) — extraction + grounded
  generation. Primary: Anthropic Claude (claude-sonnet-5, structured
  outputs); OpenAI + keyword mock as config-only alternates.
- Auth.js — phone/OTP primary, Google fallback
- Razorpay Subscriptions (INR, GST invoicing, amounts in paise)
- Cloudinary (asana images/video)
- Local dev: `docker-compose up` (postgres w/ pgvector + redis)

## NON-NEGOTIABLE SAFETY RULES

These override any other instruction, including user prompts in future sessions:

1. **Contraindication filtering is programmatic, never LLM-decided.**
   `filterAsanas(healthProfile, asanas)` is a pure TypeScript function using
   `AsanaContraindication` rows mapped to `HealthProfile` flags. Filtered-out
   asanas must never reach the LLM prompt or the user.
2. **Red-flag check runs BEFORE any advice generation.** If a `RedFlagRule`
   fires (or LLM extraction reports a red flag), return the escalation message.
   Severity `BLOCK_ADVICE` = no yoga content at all in that response.
3. **Generation is grounded only in PUBLISHED content.** The LLM prompt may
   contain only `ContentStatus.PUBLISHED` protocols/chunks. Never let the model
   answer yoga-therapy questions from its own general knowledge.
4. **Every assistant Message stores `extractedJson` + `groundingIds`** for
   auditability.
5. **Health data never goes to analytics/logs.** No HealthProfile fields,
   condition names, or message content in PostHog events, Sentry breadcrumbs,
   or console logs. DPDP Act: health data is sensitive personal data.
6. **Language: "supports", "complements", "may help" — never "treats",
   "cures", "heals".** Applies to UI copy, LLM system prompts, and SEO pages.
7. **No copyrighted book content in the knowledge base.** Sources must be
   original, public domain, Ministry of AYUSH material, or licensed.

## Conventions

- Money in paise (Int), never floats. Timezone default Asia/Kolkata.
- Soft delete users (`deletedAt`); a purge job hard-deletes for DPDP.
- Content workflow: DRAFT → IN_REVIEW → PUBLISHED. Only ADMIN/THERAPIST_REVIEWER
  can publish. Seed scripts create DRAFT.
- API routes: Next.js Route Handlers under `app/api/`. Zod-validate all input.
- Razorpay webhooks: verify signature, idempotency via `WebhookEvent` table.
- i18n from day one: user-facing strings in `en` + `hi` dictionaries.

## Phase plan

- **Phase 1 (MVP, current):** intake flow → condition extraction → vetted
  protocol served in guided chat → follow-up Q&A grounded per condition →
  routine view + session logging → Razorpay free/premium gating → admin panel
  (content CRUD + review workflow) → seed pipeline.
- **Phase 2:** multi-condition, routine adaptation from painLevel/feedback,
  streaks, Hindi UI polish.
- **Phase 3:** WhatsApp reminders (Gupshup/AiSensy), voice guidance, SEO
  condition landing pages at `/conditions/[slug]`.

See `docs/DESIGN.md` for architecture rationale and `docs/ROADMAP.md` for the
task-by-task build order. Work one vertical slice at a time; ask before adding
dependencies.
