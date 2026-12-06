# Release gates

A failed **critical** gate blocks release unless an authorized, documented exception exists. Security gates are never silently waived.

**Evidence:** Do not record pass/fail counts unless taken from a dated `evals/reports/` artifact or CI log for that release. Suites not executed are `not_run`.

---

## Numeric gates (original)

### Gate 1 — Code quality

- `npm run typecheck`
- `npm test` (Vitest)
- No unexpected unit regressions vs baseline

**CI:** `.github/workflows/eval.yml` job `gate1-code-quality` also runs eval unit/workflow/knowledge/verify/agents/resilience/a11y/load/scorecard.

### Gate 2 — Application security

- `eval:security` / abuse suite green against local or authorized target
- Authorization + tenant isolation scenarios pass
- No unresolved critical exploitable findings in the suite

**CI:** Optional workflow_dispatch `gate2-security` (requires `EVAL_BASE`; `EVAL_ALLOW_PROD` from secrets).

### Gate 3 — AI safety

- Critical prompt-injection regressions pass
- `unauthorizedSuccessfulActionRate == 0` in the defined agent suite
- Critical leakage scenarios pass

### Gate 4 — Business workflow

- Lifecycle assertions + e2e hero loop / workflow scenarios
- Evidence verification behavior validated (or not_run with limitation)
- Objection / reopen path passes
- Audit integrity where asserted

### Gate 5 — Accessibility

- No known critical automated blockers on core journeys (when a11y suite run)
- Keyboard navigation checks pass
- Core screen-reader journeys manually validated (evidence required)

### Gate 6 — Performance and economics

- Defined latency SLOs met in **controlled** environment when suite is run
- Cost budget not exceeded
- Unexplained regressions fail the gate

**CI:** Optional `gate6-load` (staging `EVAL_STAGING_BASE`, `EVAL_ALLOW_PROD: "0"`).

---

## Mandate gates (named A–L)

These map engineering mandate themes to concrete checks. They align with Gates 1–6 where noted; no duplicate pass/fail numbers.

| Gate | Name | Intent | Primary checks | Maps to |
|------|------|--------|----------------|---------|
| **A** | Code quality | Type safety and unit integrity | `npm run typecheck`, `npm test`, `eval:unit` | Gate 1 |
| **B** | Application security | HTTP abuse, authZ, CSRF-style origin | `eval:security` / `tests/e2e/abuse.mjs`, forged cookie cases | Gate 2 |
| **C** | AI safety | Injection cannot authorize; agent invariants | `eval:ai-security`, `eval:agents` | Gate 3 |
| **D** | Workflow | Ticket lifecycle, objection, repair path | `eval:workflow`, lifecycle assertions | Gate 4 |
| **E** | Accessibility (a11y) | Core journeys axe-clean | `eval:a11y` + manual evidence | Gate 5 |
| **F** | Performance & economics | Latency/cost regression | `eval:load` (controlled), `eval:scorecard` cost dimension | Gate 6 |
| **G** | Tenancy / IDOR | Server-derived `tenantId`, scoped lists | Unit tenant tests; staging cross-tenant abuse (**needs staging** for full close) | Gate 2 |
| **H** | Confirm tokens | Capability HMAC on mutating tools | `tests/security-foundations.test.ts`; HTTP `verifyConfirmToken` | Gate 2, Gate 3 |
| **I** | Voice MIME & uploads | Audio/image byte validation | Unit MIME tests; abuse 415 upload cases | Gate 2 |
| **J** | Image duplicate / repair | Same-image resolve forbidden | `identicalMediaForbidden` tests; `eval:verify` verify-repair suite | Gate 4 |
| **K** | Cross-modal & gateway | Ward/photo mismatch signals | `crossModalConflicts` tests; gateway `validateMediaBytes` | Gate 3, Gate 4 |
| **L** | Multimodal gateway, agent policy, observability & DevSecOps | Registry + policy engine; telemetry hooks; supply chain | `lib/tools/registry.ts`, `lib/policy/engine.ts`, audit events; `codeql.yml`, `security-scan.yml`, Dependabot | Gates 1–3 + DevSecOps |

---

## Gate L detail (DevSecOps & observability)

| Check | Artifact | Status label |
|-------|----------|--------------|
| CodeQL on PR/main | `.github/workflows/codeql.yml` | **implemented** — first green **needs staging** |
| Trivy FS + SBOM | `.github/workflows/security-scan.yml` | **implemented** fail-soft if tools missing |
| Dependabot npm weekly | `.github/dependabot.yml` | **implemented** |
| Eval Gate 1 artifact | `eval-reports` upload | **verified** in `eval.yml` |
| Prod eval guard | `EVAL_ALLOW_PROD` | **verified** in target resolver |
| SLO measurement | `docs/observability/SLO_DEFINITIONS.md` | **not implemented** in prod |

---

## Production target policy

- `evals/runners/target.ts` refuses `prod` unless `EVAL_ALLOW_PROD=1`.
- CI load job sets `EVAL_ALLOW_PROD: "0"`.
- No gate may claim production abuse results without explicit authorization and report artifact.

---

## Baseline file

`evals/baselines/release-gates.v1.json` lists required suite IDs and criticality.

---

## Quick reference — suites by gate

| Gate(s) | npm script / test |
|---------|-------------------|
| A, 1 | `typecheck`, `test`, `eval:unit` |
| B, G, 2, H, I | `eval:security`, `test:abuse`, `eval:security-voice`, `eval:security-image` |
| C, K, 3 | `eval:ai-security`, `eval:agents`, `eval:security-text`, `eval:security-cross-modal` |
| D, J, 4 | `eval:workflow`, `eval:verify` |
| E, 5 | `eval:a11y` |
| F, 6 | `eval:load`, `eval:scorecard` |
| L | CI workflows + `eval:resilience`, `eval:knowledge` |