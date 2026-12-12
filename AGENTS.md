# bdg-construction-manager — Agent Instructions

Desktop renovation project manager: an **Electron + React + TypeScript** client talking to a
**NestJS + PostgreSQL** API over REST. Hungarian-first UI, light/dark themes, Docker Compose
for the local stack. One pnpm monorepo.

## Key documents

| Document | Purpose |
|---|---|
| `plan/plan-en.md`, `plan/plan-hu.md` | Original product concept — **reference only, never modify** |
| `docs/EXECUTION-PLAN.md` | Living execution plan: architecture, decisions, workflow, tooling |
| `docs/ROADMAP.md` | Feature tracker — read before starting work, update in every feature PR |
| `docs/decisions/` | ADRs — read the relevant one before touching an affected area |

## Working rules

1. **Feature work follows the `feature-workflow` skill**: branch → implement with tests →
   conventional commits → PR → review → CI green → squash-merge → next feature.
2. Never modify anything under `plan/`.
3. Never commit secrets. `.env` files are git-ignored; copy from `.env.example`.
4. The Postgres data volume holds all project data. `docker compose down -v`,
   `docker volume rm`, and `prisma migrate reset` are **destructive** — explicit owner
   approval required, always.
5. Schema changes only via Prisma migrations (see `migrations` skill).
6. Every UI string is Hungarian, wrapped in i18next from the first line of UI code.
7. Follow the `conventions` skill for language, structure, and style decisions.
8. Update `docs/ROADMAP.md` status (`pending` → `in-progress` → `done`) in every feature PR.

## Repository layout

The code lands in `feat/01-scaffolding`. Layout:

```
client/    @bdg/client  — Electron (Forge) + Vite + React + MUI + Redux Toolkit/RTK Query
server/    @bdg/server  — NestJS + Prisma + Zod validation
contracts/ @bdg/contracts — Zod schemas and response types shared by client and server
docs/      execution plan, roadmap, ADRs
plan/      original concept documents (untouched)
```

## Common commands

```sh
docker compose up -d --wait   # start Postgres on 127.0.0.1:5433 (persistent volume)
pnpm --filter @bdg/server dev # run the API (http://localhost:3000/api/health)
pnpm --filter @bdg/client dev # run the Electron client
pnpm test                     # all tests (server integration tests need the DB up)
```

## MCP servers

- `context7` — current library docs (React, MUI, NestJS, Prisma, Electron)
- `postgres` — schema/data inspection against the local dev database
  (`postgresql://bdg:bdg@localhost:5433/bdg`, dev-only credentials)
- `github` — GitHub MCP; requires a one-time sign-in via `/mcps` if it reports
  "needs authentication" (the `gh` CLI works without it and is usually enough)
