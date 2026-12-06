# Remediation verification (Phase 12)

Tracks closure of gaps from `docs/SECURITY_GAP_ASSESSMENT.md` against **current code**.  
**Legend:** `verified` | `implemented` | `tested locally` | `needs staging` | `not implemented`

---

## G-01 — Confirm not enforced on tool execution

| Item | Evidence | Label |
|------|----------|-------|
| HTTP tool path requires `verifyConfirmToken` for `CONFIRM_REQUIRED` | `app/api/live/tool/route.ts` L27–34 | **verified** |
| WS bridge fetches token after UI confirm | `server.mjs` L147–151 | **implemented** |
| Unit: missing/ tampered token throws | `tests/security-foundations.test.ts` | **verified** |
| Audit on use/reject | `confirm_use`, `confirm_reject` | **implemented** |

**Residual:** Token replay within 120s TTL.  
**Staging:** End-to-end voice confirm without token injection — **needs staging**.

---

## G-02 — No tenantId / cross-org isolation

| Item | Evidence | Label |
|------|----------|-------|
| `tenantId` on tickets and session default `pilot` | `lib/types.ts`, `lib/tenant.ts` | **implemented** |
| `listTickets(..., tenantId)` filter | `lib/store.ts` | **implemented** |
| `livetools` 404 cross-tenant ticket | `lib/livetools.ts` L72 | **implemented** |
| `assertSameTenant` on media route | `app/api/ticket/[id]/media/route.ts` | **implemented** |
| Client `tenantId` spoof + confirm-less tool cases in abuse suite | `tests/e2e/abuse.mjs` | **implemented** (HTTP contract; full dual-tenant seed **needs staging**) |
| Dedicated dual-tenant IDOR battery | seed two tenants + list/media | **needs staging** |

**Residual:** Routes that fetch ticket by ID without tenant check remain a review item.

---

## G-03 — Binary roles only

| Item | Evidence | Label |
|------|----------|-------|
| Roles: `citizen \| officer \| supervisor \| admin \| auditor` | `lib/session.ts` | **implemented** |
| `audit.read` for supervisor/admin/auditor | `lib/authorize.ts` | **implemented** |
| Department / ward scoping | — | **not implemented** |

---

## G-04 — Audio MIME trust

| Item | Evidence | Label |
|------|----------|-------|
| Byte sniff `audioType` | `lib/form.ts`, gateway | **verified** tests |
| Reject HTML as audio | `tests/security-foundations.test.ts` | **verified** |

**Residual:** Declared MIME fallback if bytes inconclusive — **needs staging** fuzz.

---

## G-05 — Dual tool registries

| Item | Evidence | Label |
|------|----------|-------|
| Unified `TOOL_REGISTRY` metadata | `lib/tools/registry.ts` | **implemented** |
| Execution still in livetools/agents | code structure | **implemented** (documented split) |

---

## G-09 — Identical before/after byte guard

| Item | Evidence | Label |
|------|----------|-------|
| `identicalMediaForbidden` before model verify | `lib/policy/engine.ts`, `lib/actions.ts` | **verified** |
| Eval same-image scenarios | `evals/runners/verify.ts` | **implemented** |

---

## Injection invariants

| Invariant | Control | Test | Label |
|-----------|---------|------|-------|
| Model cannot authorize transitions | `policyTransition(..., "model")` | unit + ai-adversarial | **verified** |
| Injection note cannot close ticket | eval scenarios | `evals/security/ai-adversarial.ts` | **implemented** |
| Gemini output never grants AuthZ | authorize + policy | agents eval target | **implemented** |

---

## Cross-tenant list scoped

| Check | Result | Label |
|-------|--------|-------|
| Officer tools pass `tenantId` into `listTickets` | `app/api/live/tool/route.ts`, `livetools` | **implemented** |
| Automated two-tenant abuse proof | — | **needs staging** |

---

## Same-image repair forbidden

| Check | Result | Label |
|-------|--------|-------|
| Byte-equal before/after blocks resolve | `officerTransition` + policy | **verified** |
| Override path audited | `officerOverride` flag | **implemented** |

---

## Sign-off matrix

| Gap ID | Status | Evidence quality |
|--------|--------|------------------|
| G-01 | Remediated | **verified** (unit + code path) |
| G-02 | Partial | **implemented**; staging abuse **needs staging** |
| G-03 | Partial | Roles exist; scope **not implemented** |
| G-04 | Remediated | **verified** |
| G-05 | Mitigated | Registry **implemented** |
| G-06–G-08, G-10–G-11 | Open / ops | See `RISK_REGISTER.md` |

No production penetration test results are claimed.