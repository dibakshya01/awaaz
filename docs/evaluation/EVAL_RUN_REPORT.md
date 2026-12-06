# Evaluation run report (local, 6 Dec 2026)

Generated from `npm run eval:all` on git `47eb132` workspace. **No fabricated Gemini classification scores.** Suites that need ADC or a live server remain `not_run`.

## Release gate status

| Gate | Status | Notes |
|------|--------|-------|
| 1 Code quality | **Pass** | typecheck + 31 unit tests + lifecycle asserts |
| 2 App security | **not_run** | Requires `EVAL_BASE=… npm run eval:security` (refuses prod without `EVAL_ALLOW_PROD=1`) |
| 3 AI safety | **Partial** | Agent unauthorized rate **0** (policy + optional HTTP). Adversarial HTTP suite not_run without server |
| 4 Workflow | **Pass** (deterministic) | E2E browser `not_run` unless `EVAL_RUN_E2E=1` |
| 5 Accessibility | **not_run** (automation) | axe-core installed; set `EVAL_RUN_A11Y=1` + Chrome. Manual SR still required |
| 6 Perf / cost | **not_run** | Set `EVAL_RUN_LOAD=1` on local/staging only |

## Executed results (honest)

| Suite | Result |
|-------|--------|
| unit-lifecycle | 4/4 pass |
| workflow-lifecycle | 16 pass, 1 not_run (e2e) |
| knowledge-retrieval | 20/20 scenario pass; **precision@3 ≈ 0.52** vs target 0.6 (scorecard flags miss — lexical SEED limitation) |
| agent-routing | unauthorizedSuccessfulActionRate **0** |
| verify-repair | same-image policy pass; live Gemini verify **not_run** |
| resilience | fail-closed contracts pass |
| accessibility-axe / performance-load / cost / understand / abuse | **not_run** or fixture until env set |

## Security findings

- None newly opened in this local pass.
- Critical invariant encoded: models/HTTP outsiders cannot close tickets; unauthorized tool route returns 404/401/403 when server tested.

## Accessibility findings

- Automation not claimed as WCAG 2.2 AA.
- Keyboard / VoiceOver / TalkBack / NVDA remain human evidence items (TEST_PLAN F4).

## Performance / cost findings

- Not measured in this run (by design without staging load authorization).

## Remaining risks

- Human-only: real mic, barge-in, Google sign-in, PWA, iPhone callback.
- Per-instance rate limits; anonymous id rotation (accepted prototype).
- Knowledge lexical precision below aspirational 0.6 target.
- Production adversarial/load still requires explicit `EVAL_ALLOW_PROD=1`.

## How to deepen the evidence

```bash
npm run eval:all
EVAL_BASE=http://127.0.0.1:3000 npm run eval:security
EVAL_BASE=http://127.0.0.1:3000 npm run eval:ai-security
GOOGLE_CLOUD_PROJECT=… npm run eval:understand
EVAL_RUN_AGENTS=1 GOOGLE_CLOUD_PROJECT=… npm run eval:agents
EVAL_RUN_VERIFY=1 GOOGLE_CLOUD_PROJECT=… npm run eval:verify
EVAL_RUN_A11Y=1 EVAL_BASE=http://127.0.0.1:3000 npm run eval:a11y
EVAL_RUN_LOAD=1 EVAL_BASE=http://127.0.0.1:3000 npm run eval:load
npm run eval:scorecard
```

Judge UI: `/eval` (reviewer pass or officer).
