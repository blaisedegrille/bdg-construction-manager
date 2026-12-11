---
name: conventions
description: Code style, language and structure conventions. Use when writing or reviewing code in client/ or server/.
---

- Code, comments, commits, docs: English. UI: Hungarian, only through i18next (`client/src/renderer/i18n/hu.ts`).
- TypeScript strict, ESM. No `any` without a comment explaining why.
- Server: one Nest module per domain. Validate every input with Zod. Every project-scoped query filters by membership.
- Client: server data only through RTK Query; slices for client state; form values stay in React Hook Form.
- Electron: no Node in the renderer; preload exposes narrow named functions, never raw `ipcRenderer`. Main validates every IPC message.
- Money: integer minor units. Dates over the API: ISO 8601. Effort: decimal hours.
