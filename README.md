# BDG Felújításkezelő

Desktop app for planning and tracking renovation projects. An Electron + React client talks to
a NestJS + PostgreSQL API. See [docs/ROADMAP.md](docs/ROADMAP.md) for what is built so far.

## Quickstart

Requires Node 24+, pnpm 12 and Docker.

```sh
pnpm run setup   # install, start Postgres, apply migrations
pnpm dev         # run the API and the desktop client
```

Write `pnpm run setup`, not `pnpm setup`: the latter is a pnpm built-in.

| Service | Address |
|---|---|
| API | http://localhost:3000/api/health |
| PostgreSQL | `127.0.0.1:5433` (user, password and database `bdg`) |

## Commands

```sh
pnpm lint && pnpm typecheck
pnpm test        # needs Postgres running; uses only the bdg_test database
pnpm build       # server/dist and a packaged client in client/out
```

## Configuration

| Variable | Used by | Default |
|---|---|---|
| `BDG_API_URL` | client | `http://localhost:3000` |
| `PORT`, `HOST`, `DATABASE_URL`, `CORS_ORIGINS` | API (`server/.env`) | see `server/.env.example` |
| `POSTGRES_PORT`, `POSTGRES_PASSWORD` | Docker Compose (`.env`) | `5433`, `bdg` |

If you change the Postgres port or password, change `DATABASE_URL` to match. The password only
takes effect when the database volume is first created.

## Your data

All project data is in the Docker volume `bdg-construction-manager_postgres-data`. Stopping the
stack with `docker compose down` keeps it. **`docker compose down -v` deletes it permanently.**

### Backup and restore

```sh
pnpm backup                         # writes backups/bdg-DATE-TIME.dump
scripts/restore.sh backups/FILE     # replaces the database; asks first
```

Back up weekly and before every update, and keep copies on another disk: `backups/` is on the
same computer as the database. Stop the API before restoring. Restoring first saves the current
state, and leaves the database unchanged if the backup turns out to be damaged.
