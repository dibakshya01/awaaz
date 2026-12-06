# Baseline assessment

**Measured locally:** 6 Dec 2026 · git workspace after Workstream 13 evals.  
**Label:** tested locally (not staging/production verification).

## Automated results

| Suite | Result | Notes |
|-------|--------|-------|
| `npm test` | **31/31 pass** | core + eval-metrics |
| `npm run typecheck` | **pass** | |
| `npm run eval:unit` | **4/4 pass** | lifecycle + vitest + tsc |
| `npm run eval:workflow` | 16 pass, 1 not_run | e2e needs `EVAL_RUN_E2E=1` |
| `npm run eval:knowledge` | 20/20 scenarios; precision@3 ≈ **0.52** | vs aspirational 0.6 |
| `npm run eval:agents` | unauthorizedSuccessfulActionRate **0** | HTTP check not_run without EVAL_BASE |
| `npm run eval:resilience` | 4 pass, 2 not_run | |
| `npm run test:abuse` | **not_run** this baseline | Needs running server + EVAL_BASE |
| `npm run test:e2e` | **not_run** | Needs BASE + ACTIVATION |
| Production load | **not run** | Forbidden without authorization |

## Product claims vs evidence

| Claim | Evidence status |
|-------|-----------------|
| Closed-loop tickets | Unit lifecycle verified; full e2e not_run this pass |
| Per-call latency/cost | `recordCall` / Control Room Metrics exist (code verified) |
| Multilingual voice | Replay + datasets exist; Gemini understand eval not_run without ADC |
| Confirm before mutate | WS UI only — **gap** (see security assessment) |

## Unverified assumptions

- Live Cloud Run config matches `.env.example` roles.
- Model Armor template configured in prod.
- Reviewer pass gating enabled in prod (`JUDGE_PASS`).