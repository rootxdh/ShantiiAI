# Yoga Therapy AI

B2C AI yoga therapy chatbot for Indian users. See CLAUDE.md for project rules,
docs/DESIGN.md for architecture, docs/ROADMAP.md for build order.

## Getting started

Requires Node 20+, pnpm, and Docker.

1. `docker compose up -d` — Postgres (pgvector) + Redis
2. Copy `.env.example` → `.env` (local defaults work as-is)
3. `pnpm install`
4. `pnpm db:migrate` — applies migrations (incl. `vector` extension)
5. `pnpm db:seed` — loads `data/seed/*.json` as DRAFT content
6. `pnpm dev` — http://localhost:3000

Roadmap: docs/ROADMAP.md (M1 foundation ✅).
