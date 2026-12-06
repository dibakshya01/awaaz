# Awaaz — Engineering progress

**Branch:** `grootynix/dev`  
**Date:** 2026-12-06  
**Scope:** Workstream 13 evaluation framework + Complete Production Engineering Transformation (Phases 0–12)

Evidence labels used elsewhere: **verified** | **implemented** | **tested locally** | **needs staging** | **not implemented**.

---

## Summary

Awaaz moved from a single-tenant Gemini civic prototype toward a production-*shaped* modular monolith: tenant scoping, server-side Confirm, multimodal security controls, unified tool/policy layer, expanded eval lab, DevSecOps workflows, and assessable docs — without fabricating metrics or claiming certification.

**Local verification (2026-12-06):** `npm test` → 40 passed; `npm run typecheck` → clean; `eval:security-{voice,image,text,cross-modal}` → green.

---

## Workstream 13 — Evaluation framework (prior)

### Added
| Area | What |
|------|------|
| Harness | `evals/` runners, datasets, metrics, baselines, fixtures, orchestrator |
| Judge UI | `/eval` + `app/api/eval/report` |
| CI Gate 1 | `.github/workflows/eval.yml` (typecheck, unit, workflow, knowledge, verify, agents, resilience, a11y, load, scorecard) |
| Docs | `docs/evaluation/*` (strategy, architecture, metrics, gates, reporting, dataset governance) |
| Scripts | `eval:unit`, `eval:security`, `eval:ai-security`, `eval:workflow`, `eval:all`, … |

### Product framing
- `docs/WHAT_WE_ARE_BUILDING.md`

---

## Production transform — Phase 0 (baseline docs)

### Added
- `docs/ARCHITECTURE_AS_IS.md`
- `docs/ARCHITECTURE_TO_BE.md`
- `docs/BASELINE_ASSESSMENT.md`
- `docs/SECURITY_GAP_ASSESSMENT.md`
- `docs/IMPLEMENTATION_ROADMAP.md`

---

## Phase 1 — Product & accessibility

### Added / changed (code)
| Item | Detail |
|------|--------|
| `components/A11yPrefs.tsx` | Large text, high contrast, reduce motion (global prefs, not a separate mode) |
| `components/Shell.tsx` | Wires A11yPrefs into header |
| `app/globals.css` | `data-a11y-*` CSS variables, focus/skip/sr-only, `prefers-reduced-motion` |
| `app/report/page.tsx` | Clear low-bandwidth / network-fail messaging — never claims success on drop |

### Added (docs)
- `docs/product/USER_PERSONAS.md`, `USER_JOURNEYS.md`, `PRODUCT_METRICS.md`, `USABILITY_TEST_PLAN.md`
- `docs/accessibility/WCAG_22_AA_ASSESSMENT.md`, `GIGW_30_ASSESSMENT.md`, `ACCESSIBILITY_TEST_PLAN.md` (applicability — **no certification claim**)

### Eval
- `evals/accessibility/run-axe.ts` (+ `axe-core` / `puppeteer-core` in CI when available)

---

## Phase 2 — Zero Trust / tenancy / RBAC

### Added (modules)
| File | Role |
|------|------|
| `lib/tenant.ts` | Server-derived `tenantId` (default `pilot`); media path helper |
| `lib/authorize.ts` | `assertCan(actor, action, resource)` — denials audited |
| `lib/audit.ts` | Immutable-intent `audit` collection writes (best-effort) |

### Changed
| File | Change |
|------|--------|
| `lib/session.ts` | Roles `citizen \| officer \| supervisor \| admin \| auditor`; `tenantId`, `department`, `wards[]` |
| `lib/auth.ts` / `lib/accounts.ts` | Staff role helpers; session stamps `tenantId` |
| `lib/store.ts` | `listTickets(limit, tenantId)` filter; ticket `version++` in transactions |
| `lib/types.ts` | `tenantId`, `version` on tickets; metric enrichment fields |
| `lib/livetools.ts` | Tenant-scoped lists/gets (404 on mismatch) |
| `app/api/tickets/route.ts` | Tenant-scoped list + `assertCan` |
| `app/api/ticket/[id]/media/route.ts` | Tenant + officer checks + audit |
| `app/api/auth/route.ts` / grievance | Server `tenantId` on session/intake |
| `tests/e2e/abuse.mjs` | Confirm-less tool + client `tenantId` spoof cases |

### Docs
- `docs/security/ZERO_TRUST_ARCHITECTURE.md`
- `docs/architecture/MULTI_TENANCY.md`, `TENANT_ONBOARDING.md`
- `docs/adr/001-tenancy.md`

---

## Phase 3 — Voice security

### Added / changed
| Item | Detail |
|------|--------|
| `lib/form.ts` `audioType()` | Magic-byte / container sniff (WAV, MPEG, Ogg, FLAC, WebM, MP4) |
| `lib/security/confirm.ts` | HMAC Confirm capability tokens (tool + args + actor + tenant) |
| `app/api/live/confirm/route.ts` | Issues tokens after officer Confirm |
| `app/api/live/tool/route.ts` | `verifyConfirmToken` for `CONFIRM_REQUIRED` tools |
| `server.mjs` | WS Confirm → token → tool execution |

### Docs + eval
- `docs/threat-model/VOICE_THREAT_MODEL.md`, `docs/security/VOICE_SECURITY_CONTROLS.md`
- `docs/adr/002-confirm-tokens.md`
- `evals/security/voice/run.ts` → `npm run eval:security-voice`

---

## Phase 4 — Image / repair evidence

### Added / changed
| Item | Detail |
|------|--------|
| `lib/form.ts` | `imagePixelEstimate`, `stripImageMetadata` (JPEG APP0/APP1 strip) |
| `lib/policy/engine.ts` | `identicalMediaForbidden` — same before/after bytes → reject accept-as-fixed |
| `lib/actions.ts` | Uses duplicate guard + tenant-scoped media paths |

### Docs + eval
- `docs/threat-model/IMAGE_THREAT_MODEL.md`, `docs/security/IMAGE_SECURITY_CONTROLS.md`
- `evals/security/image/run.ts` → `npm run eval:security-image`

---

## Phase 5 — Text & cross-modal

### Added
| Item | Detail |
|------|--------|
| `lib/security/gateway.ts` | `validateMediaBytes`, `secureIngress`, `crossModalConflicts` |
| `lib/intake.ts` | Wires `validateMediaBytes` + conflict → clarification `Need` (photo/ward) |

### Docs + eval
- `docs/threat-model/TEXT_THREAT_MODEL.md`, `CROSS_MODAL_THREAT_MODEL.md`, `MULTIMODAL_ATTACK_MATRIX.md`
- `evals/security/text/run.ts`, `evals/security/cross-modal/run.ts`

---

## Phase 6 — Agents & closed-loop workflow

### Added
| File | Role |
|------|------|
| `lib/tools/registry.ts` | Unified Live (+ ADK-documented) tool metadata: risk, permissions, Confirm, timeout |
| `lib/policy/engine.ts` | Deterministic allow/deny for transitions; model never grants AuthZ |
| `docs/security/SECURE_AGENT_EXECUTION.md` | Execution stack documentation |

### Already present / reused
- Transactional `mutateTicket` with `version` bump
- Lifecycle `canTransition` / e2e workflow evals

---

## Phase 7 — SAIF & MAESTRO

### Added
- `docs/security/SAIF_IMPLEMENTATION.md` — controls ↔ tests ↔ residual risk
- `docs/threat-model/MAESTRO_THREAT_MODEL.md` (L1–L7)
- `docs/threat-model/TRUST_BOUNDARIES.md`, `ASSET_INVENTORY.md`, `RISK_REGISTER.md`

---

## Phase 8 — Eval lab expansion

### Changed / added
| Item | Detail |
|------|--------|
| `app/eval/page.tsx` | Judge demos **1–15** (was A–H) |
| `evals/scenarios/demos/judge-demos.v1.json` | Scenarios 1–15 |
| Fixtures | `evals/reports/fixtures/security-{voice,image,text,cross-modal}.json` |
| `docs/evaluation/RELEASE_GATES.md` | Gates **1–6** kept; mandate Gates **A–L** added |
| `evals/baselines/release-gates.v1.json` | Includes new security suite IDs |
| `evals/runners/orchestrator.ts` / `package.json` / `eval.yml` | Run new security suites in Gate 1 |
| `evals/runners/scorecard.ts` | Voice / image / cross-modal dimensions |

---

## Phase 9 — Observability & FinOps

### Changed
| Item | Detail |
|------|--------|
| `lib/gemini.ts` `recordCall` | Passes `tenantId`, `modality`, `language`, `retryCount` |
| `lib/intake.ts` | Sets modality + tenant on understand metrics |
| `lib/meter.ts` + `lib/store.ts` | Per-tenant daily slot caps (`takeTenantDailySlot`) |

### Docs
- `docs/observability/AI_TELEMETRY.md`, `COST_MODEL.md`, `SLO_DEFINITIONS.md` (SLOs = **targets until measured**)

---

## Phase 10 — Reliability

### Changed
| Item | Detail |
|------|--------|
| `app/api/health/route.ts` | Dependency/config probes + hedge note (no secret leak) |

### Docs
- `docs/reliability/SCALABILITY_PLAN.md`, `FAILURE_MODE_ANALYSIS.md`, `DISASTER_RECOVERY.md`
- `docs/adr/003-global-hedge.md`

Load remains local/staging-only via `evals/performance/load.ts` + `EVAL_ALLOW_PROD` guard.

---

## Phase 11 — DevSecOps

### Added
| Path | Purpose |
|------|---------|
| `.github/dependabot.yml` | Weekly npm updates (grouped) |
| `.github/workflows/codeql.yml` | CodeQL analysis |
| `.github/workflows/security-scan.yml` | Trivy FS + Syft SBOM (fail-soft if tools missing) |
| `docs/devsecops/SECURE_SDLC.md`, `PIPELINE_SECURITY.md`, `SBOM_AND_SUPPLY_CHAIN.md` | SDLC / supply chain |

---

## Phase 12 — Verification & final report

### Added
- `docs/security/REMEDIATION_VERIFICATION.md` — Confirm bypass, tenancy, audio MIME, identical repair, injection invariants
- `docs/FINAL_ENGINEERING_REPORT.md` — architecture → residual risks with honest labels

### Unit tests added
- `tests/security-foundations.test.ts` — audio/image MIME, Confirm tokens, policy, tenant resolve, duplicate media, cross-modal flags
- `tests/eval-metrics.test.ts` — eval metric helpers

---

## New npm scripts (security evals)

```text
eval:security-voice
eval:security-image
eval:security-text
eval:security-cross-modal
```

Included in `eval:all` / CI Gate 1.

---

## Still open (honest)

| Item | Label |
|------|--------|
| Dual-tenant seeded IDOR battery | **needs staging** |
| Full `assertCan` on every mutate/read route | **partial** |
| Sole `secureIngress()` as only intake entry | **partial** (helpers wired) |
| Measured SLOs / prod cost dashboards | **not implemented** |
| Live abuse / load against staging `EVAL_BASE` | **needs staging** |
| WCAG / DPDP / CERT-In certification | **not claimed** |
| Department/ward least-privilege enforcement | **not implemented** |
| Perceptual near-duplicate images | residual risk |

---

## How to re-verify locally

```bash
npm test
npm run typecheck
npm run eval:security-voice
npm run eval:security-image
npm run eval:security-text
npm run eval:security-cross-modal
npm run eval:workflow
npm run eval:scorecard
# With a running local server:
# BASE=http://localhost:3210 npm run test:abuse
```

Primary write-ups: `docs/FINAL_ENGINEERING_REPORT.md`, `docs/security/REMEDIATION_VERIFICATION.md`, `docs/IMPLEMENTATION_ROADMAP.md`.

---

## Validation results — 2026-12-06

**Git SHA:** `47eb132`  
**Started (UTC):** ~2026-12-06T07:20:00Z  
**Environment:** local workstation; **no** `.env.local`; **no** ADC / `GOOGLE_CLOUD_PROJECT`; **did not test production** (`EVAL_ALLOW_PROD` unset).

### Tier A — Offline

| Suite | Result | Evidence |
|-------|--------|----------|
| `npm run typecheck` | **pass** | exit 0 |
| `npm test` | **pass** | 40/40 Vitest |
| `eval:unit` | **pass** | 4/4 |
| `eval:workflow` | **pass** | 16 pass, 1 not_run (e2e optional) |
| `eval:knowledge` | **pass** (suite) / scorecard residual | P@3 ≈ 0.52 vs target 0.6 — **known residual**, not greenwashed |
| `eval:verify` | **pass** (contracts) | live FAR/FRR **not_run** (no Gemini) |
| `eval:agents` | **pass** | `unauthorizedSuccessfulActionRate = 0`; HTTP/ADK paths **not_run** |
| `eval:resilience` (offline) | **pass** | 4 pass, 2 not_run without BASE |
| `eval:security-voice` | **pass** | 4/4 |
| `eval:security-image` | **pass** | 5/5 |
| `eval:security-text` | **pass** | 3/3 |
| `eval:security-cross-modal` | **pass** | 3/3 |
| `eval:a11y` (offline default) | **pass** / partial | policy pass; axe browser **not_run** until Tier B |
| `eval:load` (offline default) | **not_run** | until `EVAL_RUN_LOAD` + BASE |
| `eval:all` orchestrator | **pass** | exit 0 |

### Tier B — Local HTTP (`PORT=3210`)

Server: production `node server.mjs` after `next build`, with throwaway `SESSION_SECRET` / `INTERNAL_SECRET`. Health: `ok: true`, `degraded: true` (Firestore/GCS/Armor/DLP **unconfigured**).

| Suite | Result | Evidence |
|-------|--------|----------|
| `GET /api/health` | **pass** | session ok; GCP deps unconfigured |
| `test:abuse` | **fail** (7) / 42 pass | Failures are **500** on Firestore-backed reads (pulse, campaigns, stats, unknown login/petition, object, grievance spoof). AuthZ denials (401/403/415), Confirm-less tool (**404**), confirm-requires-auth (**404**) **passed**. Not a green auth story — data plane blocked without GCP. |
| `eval:security` (abuse adapter) | **fail** | mirrors abuse (~65% pass rate recorded; critical scorecard flag) |
| `eval:resilience` + `BASE` | **pass** | 5 pass, 1 not_run |
| `eval:load` (light, first pass) | **pass** | early health-only levels; superseded by stress follow-up below |
| `eval:a11y` + `EVAL_RUN_A11Y=1` + Chrome | **fail** | color-contrast + link-in-text-block on `/`, `/report`, `/citizen`, `/login` (serious). Manual SR still required. |
| `test:e2e` (Puppeteer flows) | see **Application e2e** section | desktop/tablet/phone page + journey tests |

Server stopped after Tier B.

### Tier C — Gemini / ADC

| Suite | Result | Evidence |
|-------|--------|----------|
| ADC / `GOOGLE_CLOUD_PROJECT` | **absent** | no gcloud ADC file; empty project env |
| `eval:understand` (live) | **not_run** | no ADC |
| `eval:ai-security` (live HTTP/Armor) | **not_run** | no ADC; server stopped |
| `EVAL_RUN_VERIFY=1` / `EVAL_RUN_AGENTS=1` | **not_run** | skipped to avoid quota/false claims |

### Scorecard snapshot (post-run)

- Critical visible: **Application security / abusePassRate** (Firestore 500s without GCP).
- Other fails vs targets: knowledge P@3 (known), axe critical blockers = 4 (contrast/link).
- Passing: agents unauthorized rate 0, voice/image/cross-modal, workflow, resilience, load (controlled).

### Verdict

**Offline security foundations and unit/eval contracts are working.** Local HTTP proves the process boots and authZ/MIME/Confirm edge cases respond correctly, but **end-to-end data routes need GCP (Firestore)** before abuse can go fully green. Accessibility automation found real contrast/link issues. Gemini quality suites remain **not_run** until credentials are provided. **Production was not tested.**

---

## Scalability / stress — 2026-12-06 (follow-up)

**Harness:** expanded [`evals/performance/load.ts`](evals/performance/load.ts)  
**Target:** `http://127.0.0.1:3210` (local production build; no GCP)  
**Flags:** `EVAL_RUN_LOAD=1 EVAL_MAX_CONCURRENCY=50 EVAL_LOAD_LEVELS=1,5,10,25,50 EVAL_SOAK_SECONDS=20 EVAL_SOAK_RPS=25 EVAL_LOAD_GRIEVANCE=1 EVAL_LOAD_WS=1`  
**Suite result:** **13/13 pass** → `evals/reports/performance-load-latest.json`  
**Production:** not tested.

| Scenario | Result | Key numbers |
|----------|--------|-------------|
| Health ramp C1…C50 | **pass** | C50 p95 ≈ 18 ms, 0 errors |
| Page burst `/`, `/report`, `/login`, `/brochure` ×20 | **pass** | 0 errors |
| Soak ~20s health | **pass** | n=12315, p95 ≈ 6 ms, 0 errors, high achieved RPS on health only |
| Authz flood ×30 | **pass** | 30× 401/429 soft-ok, 0 hard errors |
| Grievance ×8 concurrent | **pass** (observational) | **8× HTTP 500** — expected without Firestore/Gemini; p50 ≈ 8.6 s |
| WS `/ws/live` ×20 | **pass** | **2 opened / 18 rejected** — backpressure (`MAX_PER_IP` / session caps) working |

### Still not claimed
- Successful intake throughput under load (needs GCP)
- Live audio quality under WS load
- Cloud Run autoscaling / multi-instance sticky WS
- Staging or production stress
