# ADR-0006: Pinned toolchain versions

**Status:** accepted (2026-12-11)

**Context:** Several `latest` tags on npm are mutually incompatible.

**Decision:**
| Package | Pin | Reason |
|---|---|---|
| `prisma`, `@prisma/client`, `@prisma/adapter-pg` | 7.10.1, identical | npm `latest` for `prisma` is an 8.0 release candidate, while the client is at 7.10 |
| `typescript` | 6.0.x | typescript-eslint 8 supports `<6.1` |
| `@nestjs/*` | 12.x | current stable; ESM |
| DTO validation | Zod directly, no `nestjs-zod` | `nestjs-zod` 5 does not support Nest 12 |

**Consequences:** Revisit when Prisma 8 is stable and typescript-eslint supports TypeScript 7. The lockfile is committed and CI installs with `--frozen-lockfile`.
