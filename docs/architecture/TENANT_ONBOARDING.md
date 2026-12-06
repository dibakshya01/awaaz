# Tenant onboarding — Awaaz

**Last updated:** 6 December 2026  
**Audience:** Engineering and municipal pilot leads.

**Legend:** **verified implemented** · **needs staging** · **not implemented**

---

## Overview

Onboarding a new municipality (`tenantId`) today is primarily **configuration + data labeling**, not a self-service admin UI.

**Default pilot tenant:** `pilot` (`DEFAULT_TENANT` in `lib/tenant.ts`).

---

## Prerequisites

| Item | Owner | Status |
|------|-------|--------|
| Chosen `tenantId` (slug) | Client + eng | Manual |
| GCP project / Cloud Run deploy | Eng | **verified implemented** pattern |
| `SESSION_SECRET`, `INTERNAL_SECRET` | Eng | **verified implemented** |
| Firestore + GCS buckets | Eng | **verified implemented** |
| Model Armor + DLP enabled | Eng | **needs staging** per env |
| Officer accounts | Eng | **partial** — accounts in Firestore |

---

## Step 1 — Register tenant identity

1. Agree slug: lowercase, 2–40 chars, `[a-z0-9_-]` — matches `tenantFromSession` validation — **verified implemented**.
2. Set `DEFAULT_TENANT_ID=<slug>` **only** for dedicated single-tenant deployments, **or** assign per-account `tenantId` for shared deploy — **verified implemented** (`lib/accounts.ts`).

**Not implemented:** Tenant registry collection or admin API.

---

## Step 2 — Officer accounts

For each staff user:

1. Create `Account` record with `role` (`officer` | `supervisor` | `admin` | `auditor`).
2. Set `tenantId` on account → flows to session on login — **verified implemented**.

Demo path: `/login` demo officer uses `DEFAULT_TENANT` — **verified implemented**.

---

## Step 3 — Wards and taxonomy

Current code uses shared `WARDS` / departments in `lib/taxonomy.ts`.

| Approach | Status |
|----------|--------|
| Use pilot wards for demo | **verified implemented** |
| Per-tenant ward list in DB | **not implemented** |

**needs staging:** Import ward list for production city.

---

## Step 4 — Smoke tests (tenant-scoped)

Run after onboarding:

| Check | Command / action | Expected |
|-------|------------------|----------|
| Session tenant | Login officer, inspect session payload server-side | Correct `tenantId` |
| List tickets | Officer queue | Only same-tenant tickets |
| Cross-tenant ticket ID | Request other tenant's UUID | 404 |
| Media | `GET /api/ticket/{id}/media` | 404 if mismatch |
| Live tool | `ticket_details` | 404 if mismatch |
| Confirm token | Issue + execute on mutate tool | Tenant bound — **tested locally** |

---

## Step 5 — Citizen entry points

| Surface | Configuration | Status |
|---------|---------------|--------|
| `/areas/[slug]` | Marketing coverage | **verified implemented** |
| Public report URL | Same deploy; tenant from officer/citizen session on auth'd flows; anonymous reports use server default tenant on intake | **verified implemented** via `resolveTenant` on grievance — **needs staging** verify anonymous citizen assigns correct tenant for city-specific deploy |

**Gap:** Anonymous citizen reports on **shared multi-tenant** deploy without login — tenant is `DEFAULT_TENANT` unless geo/campaign routing added — **not implemented** for automatic city detection.

**Mitigations today:**

- Dedicated deploy per city (`DEFAULT_TENANT_ID`).
- Future: subdomain → tenant resolver — **not implemented**.

---

## Step 6 — Audit and compliance

| Item | Status |
|------|--------|
| Enable audit log monitoring | **verified implemented** writes to Firestore `audit` |
| Export procedure | **not implemented** |
| Privacy policy URL per tenant | **not implemented** |

---

## Step 7 — Go-live checklist

- [ ] `SESSION_SECRET` rotated from demo
- [ ] `INTERNAL_SECRET` set for Live bridge
- [ ] Officer accounts provisioned with `tenantId`
- [ ] Dedicated deploy OR acknowledged shared-tenant limitation for anonymous intake
- [ ] `npm test` green (40 tests) — **tested locally**
- [ ] Abuse eval on staging — **needs staging**
- [ ] Accessibility manual AT on `/report` — **needs staging**
- [ ] Runbook handed to municipality (queue, verify, objection window)

---

## Rollback

| Action | Procedure |
|--------|-----------|
| Disable tenant | Remove officer accounts or rotate session secret — **needs staging** formal runbook |
| Data retention | Firestore/GCS lifecycle policies — **not implemented** in repo |

---

## Future automation (roadmap)

1. Admin UI: create tenant, wards, accounts — **not implemented**
2. Tenant-aware anonymous routing (host header) — **not implemented**
3. Firestore security rules by `tenantId` — **needs staging** (currently server-side only)