# ADR-0003: Typed cost entries

**Status:** accepted

**Decision:** Every cost entry is an `estimate`, a `commitment` or a `payment`. A payment may link to the commitment it settles. Tasks store planned cost only; actual cost is always derived from entries.

**Consequences:**
- Planned, committed and paid totals are sums by type and are never added together.
- Remaining commitment = commitment minus linked payments (overpayment is shown, not hidden).
- Amounts are integers in the currency's minor unit (HUF: whole Forint).
