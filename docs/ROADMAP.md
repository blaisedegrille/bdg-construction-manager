# Roadmap

Each feature is one branch (`feat/NN-slug`) delivered as one squash-merged PR. Status:
`pending` / `in-progress` / `done`. **Every feature PR sets its own entry to `done`.**

| # | Branch | Deliverable | Status |
|---|--------|--------------|--------|
| 0 | `feat/00-agentic-infra` | Plan, decision records, skills | done |
| 1 | `feat/01-scaffolding` | Monorepo, Electron client shell, NestJS+Prisma API, Docker Compose, CI | done |
| 2 | `feat/02-auth-shell` | Owner bootstrap, sign-in, app shell, navigation, themes | done |
| 3 | `feat/03-projects-backup` | Project CRUD/archive, roles and isolation, backup/restore scripts | done |
| 4 | `feat/04-planning-tasks` | Stages, tasks, contractors, list view | done |
| 5 | `feat/05-board-activity` | Kanban, milestones, dependencies, activity, comments | done |
| 6 | `feat/06-costs-time` | Typed cost entries, categories, variance summaries, effort tracking | done |
| 7 | `feat/07-documents` | Attachments, file storage, export | done |
| 8 | `feat/08-polish-release` | Search/filters, keyboard/contrast, packaging, versioning | in-progress |

## Acceptance criteria

### 0 — plan and infrastructure — done

- [x] `.claude/skills/`: feature-workflow, stack, migrations, conventions
- [x] `docs/EXECUTION-PLAN.md`, this roadmap, ADRs 0001–0006
- [x] PR template; original `plan/` documents untouched

### 1 — scaffolding — done

- [x] `docker compose up -d` starts Postgres with a persistent volume
- [x] `pnpm --filter @bdg/server dev` serves `GET /api/health` → `{"status":"ok"}`
- [x] Baseline Prisma migration applies cleanly: User, Project, ProjectMember, Contractor
- [x] Data survives `docker compose down && docker compose up -d`
- [x] `pnpm --filter @bdg/client dev` opens a security-hardened Electron window
      (contextIsolation, sandbox, no nodeIntegration, CSP)
- [x] Client renders an API-unreachable screen when the API is down, connects when it is up
- [x] RTK Query base API + Redux store + MUI theme (light/dark) wired, Hungarian i18n setup
- [x] Integration tests refuse to run on a database not named `*_test` (ADR-0005)
- [x] CI on GitHub Actions: lint + typecheck + build + API integration tests (with a
      Postgres service) green
- [x] README quickstart: full stack from one documented command sequence

### 2 — authentication and app shell — done

- [x] First-run owner bootstrap (possible only while no user exists); sign-in; sign-out
- [x] Passwords hashed with a memory-hard function; login attempts rate-limited
- [x] Every API route requires a token except health, bootstrap and login; covered by a test
- [x] Token remembered through `safeStorage`; expired token returns to sign-in
- [x] Navigation (Overview, Projects, Tasks, Costs, Documents, Settings)
- [x] Light/dark theme with follow-system, remembered; Hungarian labels complete
- [x] `@bdg/contracts` shared schemas

### 3 — projects and backup — done

- [x] Project create/edit/archive/list + search; detail view with key facts and budget
- [x] Project switcher and recently opened projects
- [x] Roles owner/editor/viewer enforced in the API; a non-member gets 404; integration tests
- [x] Empty/loading/error states and confirmation dialogs
- [x] Backup (`pg_dump`) and restore scripts, verified by a restore drill, documented in README

### 4 — planning and tasks — done

- [x] Stage management (ordered, planned period) per project
- [x] Task CRUD: title, description, status, priority, dates, deadline, estimated effort
      (hours), planned cost, checklist
- [x] Assignee is a project member or a contractor (ADR-0002); contractor CRUD
- [x] List view with filters; overdue tasks highlighted

### 5 — board, milestones, activity — done

- [x] Kanban board (Teendő / Folyamatban / Blokkolva / Kész); moving cards works by keyboard too
- [x] Milestones with target dates and completion
- [x] Dependencies displayed with violation warnings; cycles rejected
- [x] Activity history records what changed and when; comments on tasks
- [x] Overview: upcoming deadlines, overdue work, recent activity

### 6 — costs and time — done

- [x] Cost entries typed estimate/commitment/payment; payments link to commitments (ADR-0003)
- [x] Categories (anyag, munkadíj, engedély, szállítás, egyéb), vendor/contractor, task link
- [x] Project VAT rate (27% default); amounts are gross integers in Forint. Choosing another
      currency is left for after the MVP
- [x] Overview cards + variance summaries: planned vs committed vs paid, per task/stage/category
- [x] Actual effort capture; task/stage progress and milestone completion
- [x] Cost API with integration tests covering the variance math

### 7 — documents and export — done

- [x] Attach files to projects/tasks/costs: name, type, size, upload date, note
- [x] File access checks project membership
- [x] Files stored in `server/data/files`, safe filename handling, size/format limits, deletion rules
- [x] Open/download from the client; searchable document list
- [x] Export project data (JSON + CSV)
- [x] Backup/restore extended to cover stored files; storage survives container replacement

### 8 — polish and first release

- [ ] Search and filtering across tasks/costs/documents
- [ ] Keyboard navigation, visible focus, contrast review
- [x] Debian package; API as a background container (`pnpm app:start`)
- [ ] Versioning documented
- [ ] Dogfooding pass with a real renovation example; found issues fixed
