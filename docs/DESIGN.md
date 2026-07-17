# Design Decisions

## Product

B2C yoga therapy assistant for Indian users. Condition-first (users arrive with
problems: "kamar dard", "neend nahi aati", "PCOS"), not asana-first. Launch with
~10–15 conditions across 5 tracks: Musculoskeletal, Lifestyle/Metabolic, Mental
Wellness, Women's Health, Digestive/Respiratory.

## Why RAG + structured data, not fine-tuning or open chat

- No model training. Content lives in Postgres; updates are instant row edits.
- Guided chat, not open chat, at MVP: intake → mapped condition → vetted
  protocol served conversationally → follow-ups grounded in that condition's
  chunks only. Near-zero hallucination surface.
- Moat = vetted protocol data + contraindication graph + Hindi/Hinglish
  content, not the model.

## Request pipeline (chat message)

1. **Red-flag scan** — keyword patterns from `RedFlagRule` + LLM extraction's
   `redFlags[]`. Fire → escalation message, stop (severity-dependent).
2. **Extraction (LLM, JSON-only)** — map user text to condition slug(s) via
   `Condition.aliases`, confidence score, red flags, language detected.
3. **Contraindication filter (pure fn)** — remove asanas whose
   `AsanaContraindication.flag` matches the user's `HealthProfile` flags.
   Runs before prompt assembly.
4. **Retrieval** — protocol record (primary) + top-k `KnowledgeChunk` by
   pgvector cosine similarity, scoped to conditionId, PUBLISHED only.
5. **Grounded generation (LLM)** — system prompt: answer ONLY from provided
   content; include precautions; "supports" language; reply in user's language.
6. **Persist** — Message with extractedJson, groundingIds, redFlagFired,
   token counts.

## Intake (before first recommendation)

Structured buttons, ~60 seconds: age band, sex (optional), experience level,
injuries (multi-select), BP/heart condition, glaucoma, recent surgery,
pregnancy (+ trimester). Writes `HealthProfile`. Consent checkbox
(HEALTH_DATA_PROCESSING) required — versioned in `Consent`.

## Content strategy

- Sources: original protocols written in-house (books used only as reference,
  rewritten in own words), public domain classical texts, Ministry of AYUSH /
  Common Yoga Protocol material. NO copyrighted book ingestion.
- Authoring flow: draft in structured markdown/sheet → certified yoga therapist
  review (C-IAYT / SVYASA / Kaivalyadhama lineage) → bulk seed as DRAFT →
  reviewer publishes in admin panel.
- Asana library (~60–80) built first; protocols reference asanas.
- Book/reference prose may supplement `KnowledgeChunk` for follow-up Q&A but
  never substitutes the structured protocol layer.

## Business model

- Free: 1 condition, basic routine, limited chat.
- Premium ₹199–299/mo or ₹999–1499/yr via Razorpay Subscriptions; push annual.
- SEO: `/conditions/[slug]` landing pages (en + hi) funnel into the bot.
- Phase 3 WhatsApp nudges = retention engine.

## Compliance

- DPDP Act: explicit versioned consent, soft delete + purge, health data out of
  third-party analytics, data minimization.
- Drugs & Magic Remedies Act / AYUSH advertising: "supports/complements", never
  "treats/cures". Global escalation for chest pain, suicidal ideation, pregnancy
  complications, post-surgical issues.

## Decisions log

- 2026-07-17: Brand name is **ShantiiAI** (app UI, consent copy, page titles).
- 2026-07-17: OTP provider deferred; dev/staging use mock OTP (fixed code via
  Redis-backed flow so prod swap is drop-in). Revisit before launch.
- 2026-07-17: Age policy — no under-18 restriction; under-13 blocked via
  intake attestation. NOTE: DPDP treats <18 as children (parental consent);
  get legal review before launch.
- 2026-07-17: pnpm; commits pushed directly to main per milestone.
- 2026-07-17/18: LLM provider = **Anthropic Claude** (claude-sonnet-5,
  structured outputs for extraction). CEO supplied both Anthropic and OpenAI
  keys; provider abstraction (`src/lib/llm/`) keeps OpenAI + keyword mock as
  config-only alternates (LLM_PROVIDER env var).
- 2026-07-17: Low-confidence extraction → clarifying question with button
  options of closest conditions; below floor → "not supported yet" + list.

## Deferred decisions

- WhatsApp provider (Gupshup vs AiSensy vs Interakt) — Phase 3.
- Embedding model final choice (Voyage vs OpenAI text-embedding-3-small) —
  schema uses vector(1536); adjust dimension in one migration if needed.
- Android app (Capacitor vs React Native) — PWA first.
