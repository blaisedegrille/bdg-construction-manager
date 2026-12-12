# Execution Plan

How bdg-construction-manager gets built: architecture, decisions, agentic tooling, and the
feature-by-feature delivery workflow. The original product concept lives in `plan/plan-en.md`
(Hungarian: `plan/plan-hu.md`); those are historical references and stay untouched. This file
is the living plan.

## Product summary

A desktop app for planning and tracking multiple renovation projects: what happens next, who
is responsible, when work is due, what it costs, planned-vs-actual progress, and where related
documents live. Workflows and their history are the core; a Kanban board is one view of tasks
that stay connected to stages, milestones, contractors, budgets, costs, and documents.

## Architecture

- **Client**: Electron (Forge) + Vite + React + TypeScript + MUI (light/dark), Redux Toolkit
  with RTK Query for server data, Redux slices for client state, React Hook Form + Zod for
  forms. Strict Electron security: context isolation, sandbox, no Node in the renderer,
  CSP, narrow validated preload IPC.
- **API**: NestJS REST under `/api`, modular per domain (auth, projects, tasks, costs,
  documents), Prisma + PostgreSQL, Zod validation on DTOs.
- **Runtime**: Docker Compose runs PostgreSQL with a persistent volume; the API runs in
  Docker for deployment and via `pnpm` for development. The client targets a configurable
  API URL (default `http://localhost:3000`).
- **Repo**: single pnpm monorepo, `client/` (`@bdg/client`) + `server/` (`@bdg/server`), one
  CI pipeline.
- **Localization**: Hungarian-first UI via i18next, strings wrapped from day one; money as
  integer Forint; ISO 8601 dates over the API, localized display in the client.

## Decisions

Authoritative records in `docs/decisions/`:

| ADR | Decision |
|---|---|
| [ADR-0001](decisions/ADR-0001-local-single-machine-deployment.md) | First release runs locally on one machine, single primary user, no TLS |
| [ADR-0002](decisions/ADR-0002-contractor-entity.md) | `Contractor` is a first-class entity; task assignee is a member or a contractor |
| [ADR-0003](decisions/ADR-0003-typed-cost-entries.md) | Cost entries are typed (estimate / commitment / payment), payments link to commitments |
| [ADR-0004](decisions/ADR-0004-templates-post-mvp.md) | Project templates are post-MVP |
| [ADR-0005](decisions/ADR-0005-testing-and-ci.md) | GitHub Actions CI + API integration tests from feature 1, on a separate test database |
| [ADR-0006](decisions/ADR-0006-pinned-toolchain.md) | Pinned toolchain: Prisma 7, TypeScript 6, NestJS 12 |

Additional standing decisions from planning (not big enough for an ADR):

- Merge strategy: squash-merge after green CI + clean reviewer pass, then continue.
- Auth: JWT, valid for 30 days, signed with a secret generated on first start; first-run bootstraps the single owner account; client remembers credentials.
- Effort unit: hours (decimal allowed).
- Task dependencies in MVP: display + warn on violation, no auto-scheduling.
- Tasks store **planned** cost only; actuals derive from cost entries (see ADR-0003).
- File storage: `server/data/files` on the host (not S3) for the first release. The API runs on
  the host, and `docker compose down -v` cannot delete it there.
- Backups: manual on-demand `pg_dump` + documented restore; weekly reminder is enough.
- Spreadsheet import: not in MVP.
- Networking: API and Postgres bind to `127.0.0.1`. Postgres uses host port **5433** (5432 is
  often taken by other local projects). CORS allows only the client's known origins.
- The packaged client loads from a custom `app://bdg` scheme, not `file://`, so it has a real
  origin for CORS and CSP.
- Remembered credentials: the token is encrypted with Electron `safeStorage` in the main
  process and never written to renderer storage. With no OS keyring, sign-in lasts one session.
- Backups come before real data: the backup/restore scripts ship with projects (feature 3).
- Request/response schemas move to a shared `@bdg/contracts` package when feature 2 adds the
  first real DTOs, so client and server cannot drift.

## Agentic infrastructure

Four skills in `.claude/skills/` (a location both Claude Code and OpenCode discover):
`feature-workflow` (the delivery loop), `stack` (Docker), `migrations` (Prisma rules),
`conventions` (code style). Destructive operations (`docker compose down -v`,
`docker volume rm`, `git push --force`, `prisma migrate reset`, hard resets) always need
explicit owner approval.

An earlier revision described a larger `.opencode/` setup (agents, commands, permissions,
MCP configuration). It was never committed and is not needed to deliver features.

## Delivery workflow

1. Pick the next `pending` feature in `docs/ROADMAP.md`; branch `feat/NN-slug` from `main`.
2. Implement with tests; conventional commits (`feat`, `fix`, `chore`, `docs`, `test`, `ci`).
3. Push, open a PR using `.github/PULL_REQUEST_TEMPLATE.md`, title `feat(NN): summary`.
4. Review the full diff; fix findings, push again.
5. Wait for green CI (`gh pr checks --watch`).
6. Squash-merge (`gh pr merge --squash --delete-branch`), mark the feature `done` in
   `docs/ROADMAP.md` (included in the feature PR itself).
7. Start the next feature if the session has capacity; otherwise leave ROADMAP accurate.

## Feature sequence

Tracked with acceptance criteria in `docs/ROADMAP.md`:

0. `feat/00-agentic-infra` — plan, decision records, skills
1. `feat/01-scaffolding` — monorepo, Electron client shell, NestJS+Prisma API, Compose, CI
2. `feat/02-auth-shell` — owner bootstrap, sign-in, app shell, navigation, themes
3. `feat/03-projects-backup` — project CRUD/archive, roles and isolation, backup/restore scripts
4. `feat/04-planning-tasks` — stages, tasks, contractors, list view
5. `feat/05-board-activity` — Kanban, milestones, dependencies, activity, comments
6. `feat/06-costs-time` — typed cost entries, categories, variance summaries, effort
7. `feat/07-documents` — attachments, volume storage, export
8. `feat/08-polish-release` — search/filters, a11y, packaging, versioning

## Non-goals (first release)

Real-time collaboration, mobile apps, offline sync, templates (ADR-0004), accounting/billing
integrations, invoice recognition, critical-path Gantt scheduling, internet-facing deployment
(Phase 7 in the concept document).

## Expectations

One feature ≈ one agent session; `docs/ROADMAP.md` carries context across sessions. Estimates
in the concept document remain rough; the roadmap tracks done/pending, not dates.
