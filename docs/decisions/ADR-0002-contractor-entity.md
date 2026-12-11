# ADR-0002: Contractor is a first-class entity

**Status:** accepted

**Decision:** `Contractor` is its own entity with no login. A task's assignee is either a project member or a contractor, never both.

**Consequences:**
- `Task` has two nullable foreign keys (member, contractor) and a database CHECK that at most one is set.
- Contractors are shared across all projects of the installation, so the same plumber is entered once. Revisit if multiple unrelated users ever share one installation.
