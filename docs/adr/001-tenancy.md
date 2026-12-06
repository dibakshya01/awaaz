# ADR 001: Server-derived tenancy with pilot default

**Status:** Accepted  
**Date:** 2025-12-06  
**Evidence:** **implemented** in code; multi-tenant staging tests **needs staging**

---

## Context

Awaaz will serve multiple municipalities on shared infrastructure. Officers must not read another tenant's tickets. Citizens inherit tenant from session or default pilot municipality.

Prior gap G-02 (no tenantId) documented in `docs/SECURITY_GAP_ASSESSMENT.md` — remediated in application layer.

---

## Decision

1. Add optional `tenantId` on `Ticket` and session (`lib/types.ts`, `lib/session.ts`).
2. Resolve actor tenant via `resolveTenant(session)` defaulting `DEFAULT_TENANT_ID` or `"pilot"` (`lib/tenant.ts`).
3. Scope `listTickets(limit, tenantId)` with filter `(t.tenantId || "pilot") === tenantId` (`lib/store.ts`).
4. Prefix media paths `tenantId/ticketId/name` (`mediaPath`).
5. Enforce `assertSameTenant` on sensitive routes (e.g. media).

---

## Consequences

**Positive**

- Cross-tenant list leakage reduced for tools passing `tenantId` into `listTickets`.
- Confirm tokens bind `tenantId` — mismatch rejected.

**Negative**

- Not database-enforced RLS — buggy route can omit check.
- Legacy tickets without field behave as `pilot`.

---

## Alternatives considered

| Option | Rejected because |
|--------|------------------|
| Separate DB per city | Ops cost for pilot phase |
| Client-supplied tenant only | Spoofable |

---

## Verification

| Test | Label |
|------|-------|
| `resolveTenant` defaults | **verified** `tests/security-foundations.test.ts` |
| Cross-tenant HTTP battery | **needs staging** expansion in abuse suite |