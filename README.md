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

## Install on Debian or Ubuntu

The package contains the desktop app. The API and the database run in Docker in the background
and start again whenever Docker starts.

```sh
pnpm install
pnpm app:start      # build and start the API and the database
pnpm package:deb    # build the package
sudo apt install --reinstall ./client/out/make/deb/x64/bdg-construction-manager_*_amd64.deb
```

Then open **BDG Felújításkezelő** from the application menu. To update, run `pnpm backup`,
`git pull` and the same commands again. To remove the app, run
`sudo apt remove bdg-construction-manager` and `pnpm app:stop`; your data stays.

Keep this repository folder: uploaded documents are stored in it.

`pnpm dev` stops the background API, because both use port 3000. Run `pnpm app:start` afterwards.

The setup is tested with rootless Docker. With regular Docker, uploaded files belong to root.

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

- Projects, tasks and costs: Docker volume `bdg-construction-manager_postgres-data`. Stopping the
  stack with `docker compose down` keeps it. **`docker compose down -v` deletes it permanently.**
- Uploaded documents: `server/data/files`.

### Backup and restore

```sh
pnpm backup                                  # writes backups/bdg-DATE-TIME/
scripts/restore.sh backups/bdg-DATE-TIME     # replaces everything; asks first
```

A backup holds the database and the uploaded documents. Back up weekly and before every update,
and keep copies on another disk: `backups/` is on the same computer as the data. Stop the API
(`pnpm app:stop`) before restoring. Restoring first saves the current state, and changes nothing if the backup
turns out to be damaged.
