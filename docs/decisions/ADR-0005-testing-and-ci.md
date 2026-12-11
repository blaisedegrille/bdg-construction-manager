# ADR-0005: CI and API integration tests from feature 1

**Status:** accepted

**Decision:** GitHub Actions runs lint, typecheck, build and API integration tests (real PostgreSQL) on every PR.

**Consequences:**
- Integration tests run **only** against a database whose name ends in `_test`; the test setup refuses anything else. The development database holds real project data and tests delete rows.
- Locally the test database lives in the same container (`bdg_test`); in CI it is a service container.
