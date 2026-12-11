# ADR-0001: Local, single-machine deployment

**Status:** accepted

**Decision:** The first release runs on one computer for one primary user, without TLS.

**Consequences:**
- The API and PostgreSQL ports bind to `127.0.0.1` only; without TLS they must not be reachable from the network.
- Accounts, membership and project isolation are still modelled, so a later hosted release does not need a data-model rewrite.
- Internet-facing deployment is a separate project (concept document, Phase 7).
