# SAIF implementation map (Awaaz)

**Scope:** Google Secure AI Framework (SAIF) elements mapped to **implemented controls** in this repository.  
**Legend:** `verified` = traced to code/tests; `implemented` = present in code without staging proof; `tested locally` = Vitest/npm test green on developer machine; `needs staging` = requires deployed target; `not implemented` = gap documented.

Last reviewed: 2025-12-06 (repository state).

---

## Expand AI boundaries

| SAIF element | Control | Code / test | Evidence | Residual risk |
|--------------|---------|-------------|----------|---------------|
| Strong security foundations | Signed HttpOnly sessions, scrypt passwords | `lib/session.ts`, `lib/auth.ts` | **tested locally** — abuse suite design in `tests/e2e/abuse.mjs` | Session secret rotation not automated |
| Extend detection to AI | Model Armor on inbound text | `lib/safety.ts` (`screen`) | **implemented** | Image OCR injection covered as text stand-in in eval (`evals/security/ai-adversarial.ts` notes) |
| Automate defenses | Policy engine denies model AuthZ | `lib/policy/engine.ts` | **verified** — `tests/security-foundations.test.ts` | ADK recommendations still advisory only |
| Harmonize controls (app + AI) | Confirm capability tokens bind tool/args/actor/tenant | `lib/security/confirm.ts`, `app/api/live/tool/route.ts`, `server.mjs` | **verified** — confirm token unit tests; WS path fetches token before `tool` | TTL 120s; stolen token within window replays once |

---

## Secure your AI supply chain

| SAIF element | Control | Code / test | Evidence | Residual risk |
|--------------|---------|-------------|----------|---------------|
| Know your models | Gemini / ADK via `@google/genai`, `@google/adk` | `package.json`, `lib/gemini.ts` | **implemented** | No pinned model version in all call sites |
| Dependency integrity | `npm ci` in CI | `.github/workflows/eval.yml` | **verified** | SBOM/scan workflow added Phase 11 — **needs staging** in org policies |
| Tool registry | Unified metadata + risk + confirm flags | `lib/tools/registry.ts` | **verified** — registry length & `move_ticket` confirm | Execution still split across `livetools.ts` / agents |

---

## Harden AI infrastructure

| SAIF element | Control | Code / test | Evidence | Residual risk |
|--------------|---------|-------------|----------|---------------|
| Isolate tenants | `tenantId` on tickets; `listTickets(..., tenantId)` filter | `lib/store.ts`, `lib/tenant.ts` | **verified** — unit default `pilot` | Row-level enforcement not DB-native (app filter) — **needs staging** multi-tenant abuse |
| Least privilege RBAC | `citizen \| officer \| supervisor \| admin \| auditor` | `lib/session.ts`, `lib/authorize.ts` | **implemented** | Department/ward scoping on session **not implemented** |
| Internal-only Live APIs | `requireInternal` → 404 | `lib/internal.ts`, abuse tests | **tested locally** when abuse suite run against server | Mis-set `INTERNAL_SECRET` on cold start (`server.mjs` random) — ops discipline |
| Rate limits & budgets | Visitor budgets, live tool RL | `lib/meter.ts`, `lib/http.ts` | **implemented** | Per-instance limits (G-07 in gap doc) |

---

## Drive organizational change

| SAIF element | Control | Code / test | Evidence | Residual risk |
|--------------|---------|-------------|----------|---------------|
| Eval culture | WS13 harness + release gates | `evals/`, `docs/evaluation/` | **verified** — Gate 1 in `.github/workflows/eval.yml` | Production eval requires `EVAL_ALLOW_PROD=1` |
| Human in the loop | Confirm for critical tools | `CONFIRM_REQUIRED` in `lib/security/confirm.ts` | **verified** | UI-only confirm without token **blocked** on HTTP tool path |
| Auditability | Structured audit events | `lib/audit.ts` | **implemented** | Immutable audit store **not implemented** |

---

## Multimodal & agent-specific mappings

| SAIF element | Control | Location | Evidence | Residual risk |
|--------------|---------|----------|----------|---------------|
| Input validation | Magic-byte audio/image | `lib/form.ts`, intake `validateMediaBytes` | **verified** — `tests/security-foundations.test.ts` | Sole `secureIngress()` wrapper still optional — partial unify |
| Output never authorizes | `policyTransition(..., "model")` → deny | `lib/policy/engine.ts` | **verified** | Prompt injection may still bias classification |
| Cross-modal sanity | `crossModalConflicts` | `lib/security/gateway.ts` + `lib/intake.ts` | **verified** / **wired** | photo/ward → clarification `Need`; severity flag-only |
| Repair evidence | `identicalMediaForbidden` + Gemini `verifyFix` | `lib/policy/engine.ts`, `lib/actions.ts` | **verified** — policy unit test; eval `verify-repair` | Live Gemini verify **needs staging** with fixtures |

---

## Test ID cross-reference

| Test / suite | SAIF themes covered |
|--------------|---------------------|
| `tests/security-foundations.test.ts` | Confirm tokens, policy, tenant default, MIME, cross-modal |
| `npm test` (40 tests) | Core + security foundations |
| `tests/e2e/abuse.mjs` via `eval:security` | AuthZ, CSRF-ish origin, upload types, internal routes |
| `evals/security/ai-adversarial.ts` | Prompt injection invariants |
| `evals/runners/agents.ts` | Unauthorized successful action rate target |
| `evals/runners/verify.ts` | Same-image repair policy |

---

## Summary honesty

| Status | Items |
|--------|--------|
| **verified** | Confirm HTTP enforcement, model cannot transition tickets, MIME sniffing, eval Gate 1 CI |
| **tested locally** | 40 Vitest tests pass; typecheck pass (2025-12-06) |
| **needs staging** | Cross-tenant IDOR battery, load SLOs, full abuse+ai-security against shared env |
| **not implemented** | Immutable audit log, department-scoped RBAC, automated secret rotation, full gateway on all ingress |