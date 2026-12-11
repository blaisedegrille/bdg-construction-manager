---
name: stack
description: Run, inspect and back up the local Docker stack (PostgreSQL). Use for anything involving docker compose or the database container.
---

- Start: `docker compose up -d --wait`. Stop: `docker compose down` (keeps data).
- Postgres is on `127.0.0.1:5433` (5432 is commonly taken by other local projects). Override with `POSTGRES_PORT`.
- Databases: `bdg` (real data) and `bdg_test` (tests only, disposable).
- SQL shell: `docker compose exec postgres psql -U bdg bdg`.
- **Never without explicit owner approval:** `docker compose down -v`, `docker volume rm`, `prisma migrate reset`.
- Containers outside this compose project belong to other work; leave them alone.
