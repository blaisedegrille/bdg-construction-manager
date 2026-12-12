# ADR-0003: Typed cost entries

**Status:** accepted

**Decision:** Every cost entry is an `estimate`, a `commitment` or a `payment`. A payment may link to the commitment it settles. Tasks store planned cost only; actual cost is always derived from entries.

**Consequences:**
- Planned, committed and paid totals are sums by type and are never added together.
- Remaining commitment = commitment minus linked payments (overpayment is shown, not hidden).
- Amounts are integers in the currency's minor unit (HUF: whole Forint).

**Calculation rules** (`server/src/costs/summary.ts`):
- *Planned*: estimate entries. A task with no estimate entries counts with its planned cost, so estimates replace the planned cost instead of adding to it.
- *Expected*: everything paid, plus what is still owed on commitments. This is compared with the plan and the budget.
- Amounts are gross. Net values are derived from the project's VAT rate and only displayed.
- A commitment with linked payments cannot be deleted or turned into another type.
