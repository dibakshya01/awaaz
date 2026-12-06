# Multi-tenancy — Awaaz

**Last updated:** 6 December 2026  
**Model:** Single application deployment, logical isolation by `tenantId` (municipality).

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Tenant identifier

| Rule | Implementation | Status |
|------|----------------|--------|
| Format | `^[a-z0-9_-]{2,40}$` (normalized lowercase) | **verified implemented** (`lib/tenant.ts`) |
| Default | `DEFAULT_TENANT` env or `pilot` | **verified implemented** |
| Source of truth | Signed session `tenantId` | **verified implemented** |
| Client-supplied tenant | Ignored on resolve | **verified implemented** |

```typescript
// Server-derived only — see lib/tenant.ts
resolveTenant(session) → tenantFromSession(session) || DEFAULT_TENANT
```

---

## Data partitioning

### Tickets (Firestore)

| Aspect | Behavior | Status |
|--------|----------|--------|
| Field `ticket.tenantId` | Set at intake | **verified implemented** (`lib/intake.ts`) |
| List filter | `listTickets(limit, tenantId)` filters in memory | **verified implemented** (`lib/store.ts`) |
| Legacy tickets without tenant | Treated as `pilot` | **verified implemented** |

**Note:** Filter-after-fetch pattern — **needs staging** load test at scale; compound index query **not implemented**.

### Media (GCS)

| Aspect | Behavior | Status |
|--------|----------|--------|
| Path layout | `{tenantId}/{ticketId}/{filename}` | **verified implemented** `mediaPath()` |
| Intake upload | Uses input `tenantId` from server | **verified implemented** |
| After photo | `mediaPath(current.tenantId, ...)` | **verified implemented** (`lib/actions.ts`) |

### Sessions and accounts

| Aspect | Behavior | Status |
|--------|----------|--------|
| Officer account tenant | `Account.tenantId` → session | **verified implemented** (`lib/accounts.ts`) |
| Demo login | `DEFAULT_TENANT` | **verified implemented** (`app/api/auth/route.ts`) |

---

## Access control across tenants

| Scenario | Behavior | Status |
|----------|----------|--------|
| Officer A reads ticket B (other tenant) | HTTP 404 Ticket not found | **verified implemented** `assertSameTenant` |
| Live tool ticket lookup | Tenant filter in `livetools` | **verified implemented** |
| Confirm token | Bound to `tenantId` | **verified implemented**; **tested locally** |
| AuthZ module | `tenant_mismatch` audit | **implemented** in `assertCan`; **wired** on ticket list + media tenant checks |

**Oracle resistance:** Cross-tenant returns **404** not 403 — **verified implemented** (comment in `tenant.ts`).

---

## Tool and agent scope

| Surface | Scoping | Status |
|---------|---------|--------|
| `runTool(..., { tenantId })` | Passed from session | **verified implemented** |
| ADK routing during intake | Uses ticket's tenant | **verified implemented** |
| Metrics / queue APIs | **needs staging** audit each route for tenant filter |

---

## Configuration per tenant

| Config type | Status |
|-------------|--------|
| Wards taxonomy | Shared `lib/taxonomy.ts` — **not implemented** per-tenant wards |
| Branding / logo | **not implemented** |
| Armor/DLP templates | Global `lib/config.ts` — **needs staging** per-tenant overrides |
| `DEFAULT_TENANT_ID` env | Single-tenant deploy knob — **verified implemented** |

---

## Deployment patterns

| Pattern | Description | Status |
|---------|-------------|--------|
| **A — Shared stack** | One Cloud Run, many tenants via session | Current code path — **verified implemented** |
| **B — Silo deploy** | One service per municipality | **not implemented** (ops procedure only) |
| **C — Dedicated project** | GCP project per city | **not implemented** |

---

## Isolation guarantees (honest)

| Guarantee | Level |
|-----------|-------|
| Ticket ID enumeration across tenants | Mitigated by 404 + auth — **partial** |
| Media URL guessing | Private GCS + API proxy — **verified implemented** |
| Audit log separation | `tenantId` on events — **verified implemented**; query UI **not implemented** |
| Noisy neighbour (CPU) | Shared service — **needs staging** quotas |

---

## Testing

| Test | Status |
|------|--------|
| `resolveTenant` default and override | **tested locally** |
| Cross-tenant manual API test | **needs staging** |

---

## Related documents

- [`TENANT_ONBOARDING.md`](TENANT_ONBOARDING.md)
- [`ZERO_TRUST_ARCHITECTURE.md`](../security/ZERO_TRUST_ARCHITECTURE.md)