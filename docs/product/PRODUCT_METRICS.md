# Product metrics — Awaaz

**Last updated:** 6 December 2026  
**Purpose:** Define what we measure in product and ops, tied to code instrumentation where it exists.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## North-star outcomes

| Metric | Definition | Why it matters |
|--------|------------|----------------|
| **Reports filed / week** | Successful `intake()` completions | Core product value |
| **Median time-to-route** | Ticket created → first `Routed` lifecycle entry | Ops responsiveness |
| **Verified resolution rate** | Resolved with `verification.verdict === "fixed"` vs override | Trust in closure |
| **Objection rate** | Objects / Resolved tickets | False-closure signal |
| **Live session completion** | WS sessions ending without error | Voice UX quality |

---

## Intake funnel

| Stage | Event / field | Source | Status |
|-------|---------------|--------|--------|
| Started | Form POST `/api/grievance` | API logs | **verified implemented** |
| Guarded (no file) | HTTP 422 `Need` | intake | **verified implemented** |
| Screen blocked | 422 from Armor | `screen` | **verified implemented** |
| Understood | `IntakeEvent understood` | intake emit | **verified implemented** |
| Ticket created | `ticketId`, `grievanceId` | Firestore | **verified implemented** |
| Redactions | `redactions` count | DLP | **verified implemented** |

**Gap:** Unified funnel dashboard — **not implemented** (metrics API partial).

---

## Voice and Live

| Metric | Instrumentation | Status |
|--------|-----------------|--------|
| Live session duration | `server.mjs` WS lifecycle | **verified implemented** (console) |
| Tool invocations | `audit` `tool_exec` / confirm events | **partial** — confirm audited; not all tools |
| Confirm reject rate | `confirm_reject` audit | **verified implemented** |
| Cost per Live minute | `lib/meter.ts` / Gemini usage | **verified implemented** (officer metrics page) |

---

## Control room

| Metric | Definition | Status |
|--------|------------|--------|
| Queue depth | Open tickets by state | **verified implemented** (`/api/tickets`) |
| Priority score distribution | `priorityScore` | **verified implemented** |
| Cluster frequency | `clusterKey` aggregation | **verified implemented** |
| Officer transition latency | `lifecycle[].at` deltas | **verified implemented** (derivable) |

---

## Verification and trust

| Metric | Definition | Status |
|--------|------------|--------|
| Photo verify pass rate | `verifyFix` verdicts | **verified implemented** |
| Identical-photo blocks | `identicalMediaForbidden` | **verified implemented**; **tested locally** |
| Officer override rate | `verification.officerOverride` | **verified implemented** |

---

## Security and compliance (product-facing)

| Metric | Definition | Status |
|--------|------------|--------|
| AuthZ deny rate | `authz_deny` audit | **implemented** — fires on `assertCan` denials (ticket list + expanding) |
| Tenant mismatch attempts | `tenant_mismatch` audit | **verified implemented** in `authorize.ts` |
| Media access audit | `media_access` | **verified implemented** |

---

## Accessibility (product)

| Metric | Target | Status |
|--------|--------|--------|
| A11y pref adoption | % sessions with any `awaaz_a11y` flag | **not implemented** (client-only localStorage; no telemetry) |
| Keyboard task success | Report without pointer | **needs staging** |
| axe serious violations | Zero on core URLs | **needs staging** (`npm run eval:a11y`) |

---

## Evaluation program alignment

Release gates and eval scorecards: [`docs/evaluation/RELEASE_GATES.md`](../evaluation/RELEASE_GATES.md), [`EVALUATION_METRICS.md`](../evaluation/EVALUATION_METRICS.md).

| Suite | Command | Status |
|-------|---------|--------|
| Unit + security | `npm test` (40 tests) | **tested locally** |
| Abuse / adversarial | `evals/security/*` | **verified implemented** |
| Accessibility | `npm run eval:a11y` | **needs staging** (axe optional) |

---

## Tenant-scoped metrics (SaaS)

| Metric | Definition | Status |
|--------|------------|--------|
| Tickets per `tenantId` | Filter `listTickets(..., tenantId)` | **verified implemented** |
| Per-tenant audit export | Firestore `audit` collection query | **needs staging** (no admin UI) |

---

## Anti-metrics (what we do not optimize)

- Raw LLM token volume without resolution outcomes.
- Closures without verification or objection window.
- Citizen PII in logs (redaction fail-closed).

---

## Reporting cadence (recommended)

| Audience | Cadence | Content |
|----------|---------|---------|
| Pilot municipality | Weekly | Funnel, queue, verify, objections |
| Engineering | Per release | Vitest + eval scorecard |
| Security | Per release | Confirm reject, tenant mismatch, abuse suite |