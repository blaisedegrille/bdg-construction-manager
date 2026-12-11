---
name: migrations
description: Rules for Prisma schema changes and migrations. Use before editing schema.prisma or anything under prisma/migrations.
---

- Edit `server/prisma/schema.prisma`, then `pnpm --filter @bdg/server exec prisma migrate dev --name <slug>`, then `prisma generate`.
- Prisma 7 does not generate the client automatically after `migrate dev`.
- Never edit a migration that is on `main`; add a new one.
- If Prisma proposes a reset, stop and ask the owner: the database holds real data.
- Data-changing migrations (drop, rename, type change) need a hand-checked SQL file.
- Deployment and CI use `prisma migrate deploy`.
