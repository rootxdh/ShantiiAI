# Deployment Runbook — Vercel + Neon + Upstash

Architecture: Vercel (Next.js app, serverless) · Neon (Postgres + pgvector) ·
Upstash (Redis, TLS). No separate worker at launch — publishing content runs
chunk+embed inline (`INGEST_INLINE=true`).

## 1. Neon (database)

1. neon.tech → New project (region: AWS ap-southeast-1 Singapore — closest to
   Indian users on the free tier).
2. Copy the **pooled** connection string (with `-pooler`) for the app, e.g.
   `postgresql://user:pass@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
3. pgvector is supported out of the box — our initial migration runs
   `CREATE EXTENSION IF NOT EXISTS "vector"`.

## 2. Upstash (Redis)

1. console.upstash.com → Create database (region: ap-southeast-1).
2. Copy the **rediss://** connection URL (TLS).

## 3. One-time database setup (run locally)

```sh
DATABASE_URL="<neon-url>" pnpm db:deploy      # apply migrations
DATABASE_URL="<neon-url>" pnpm db:seed        # seed sample content as DRAFT
# publish content through /admin on the deployed app, or for the demo data:
DATABASE_URL="<neon-url>" OPENAI_API_KEY="<key>" pnpm ingest:all   # after publishing
```

Grant yourself admin after first login on prod:
```sh
DATABASE_URL="<neon-url>" pnpm make-admin <your-phone>
```

## 4. Vercel project settings

- Framework preset: Next.js (defaults are fine; `postinstall` runs
  `prisma generate` automatically).
- Environment variables (Production):

| Var | Value |
|---|---|
| `DATABASE_URL` | Neon pooled URL |
| `REDIS_URL` | Upstash rediss:// URL |
| `AUTH_SECRET` | fresh `openssl rand -base64 32` (do NOT reuse dev) |
| `ANTHROPIC_API_KEY` | Claude key (chat generation + extraction) |
| `OPENAI_API_KEY` | OpenAI key (embeddings) |
| `INGEST_INLINE` | `true` |
| `OTP_MOCK` | `true` ⚠️ staging only — OTP is 123456 for ANY number; replace with MSG91/Twilio before public launch |

## 5. Deploy

Push to `main` (Vercel auto-deploys) or `vercel --prod` from the CLI.

## 6. Post-deploy smoke test

1. `/` renders, EN/हिं toggle works.
2. Log in (OTP 123456 while OTP_MOCK=true) → intake → dashboard.
3. `pnpm make-admin <phone>` against the prod DB → `/admin` loads.
4. Publish content in `/admin` (inline ingest runs) → chat returns a protocol
   card and grounded answers.
5. Red-flag test: "chest pain" → escalation, no advice.

## Known launch blockers (tracked)

- OTP_MOCK must be replaced with a real SMS provider before public users.
- Razorpay billing (M7) deferred.
- Real therapist-reviewed content still needed (samples are placeholders).
