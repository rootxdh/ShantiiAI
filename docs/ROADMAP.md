# Build Roadmap — Phase 1 MVP (~6–8 weeks)

Work one milestone per Claude Code session where possible. Each should end
with something runnable/testable.

## M1 — Foundation
- [ ] `docker-compose up` works: pgvector/pgvector:pg16 + redis:7
- [ ] Prisma connected, `vector` extension migration, initial migrate from
      `prisma/schema.prisma`
- [ ] Env scaffolding (`.env.example`), Zod-validated env loader
- [ ] Seed script skeleton reading `data/seed/*.json`

## M2 — Auth + Intake
- [ ] Auth.js with phone OTP (dev: mock OTP provider; prod: MSG91/Twilio later)
- [ ] Intake flow UI (multi-step, structured buttons) → HealthProfile + Consent
- [ ] Middleware: routes requiring completed intake

## M3 — Knowledge base + Admin
- [ ] Admin panel (role-gated): CRUD for Asana, Condition, Protocol +
      ProtocolStep ordering, RedFlagRule
- [ ] Review workflow: DRAFT → IN_REVIEW → PUBLISHED (reviewer-only publish)
- [ ] Seed: sample data from `data/seed/` (3 conditions, ~15 asanas) as DRAFT

## M4 — Extraction + Safety pipeline
- [ ] `POST /api/chat/extract` — Claude JSON extraction: condition slugs,
      confidence, redFlags, language
- [ ] Red-flag engine (global + per-condition rules), severity handling
- [ ] `filterAsanas(profile, asanas)` pure function + unit tests
- [ ] Escalation responses (en + hi)

## M5 — Grounded chat
- [ ] Conversation/Message persistence
- [ ] Ingestion worker (BullMQ): published content → chunk → embed →
      KnowledgeChunk
- [ ] Retrieval: protocol + top-k chunks scoped to condition, PUBLISHED only
- [ ] Grounded generation endpoint with streaming; store extractedJson,
      groundingIds
- [ ] Chat UI: intake → problem → protocol card → follow-up Q&A

## M6 — Routine + Progress
- [ ] UserRoutine start from protocol; routine view (today's session)
- [ ] SessionLog + feedback (FELT_PAIN triggers check-in prompt)
- [ ] Basic streak display

## M7 — Billing
- [ ] Razorpay Subscriptions: plans, checkout, webhooks (signature verify +
      WebhookEvent idempotency)
- [ ] Free-tier gating (1 condition, chat message cap)
- [ ] GST invoice records (paise, invoiceNumber sequence)

## M8 — Polish + Launch
- [ ] i18n en/hi dictionaries; Hinglish tone check in prompts
- [ ] Sentry + PostHog (verify NO health data in events)
- [ ] Landing page + `/conditions/[slug]` SEO pages (published only)
- [ ] Deploy (Vercel or Oracle ARM), Neon/Supabase Postgres, Upstash/managed
      Redis
- [ ] Real content: 10–15 reviewed conditions seeded and published

## Parallel (not code)
- [ ] Author asana library (60–80) + top conditions in `data/seed/` format
- [ ] Engage certified therapist reviewer (target: reviewed by week 5)
- [ ] Consent + disclaimer copy (en/hi)
