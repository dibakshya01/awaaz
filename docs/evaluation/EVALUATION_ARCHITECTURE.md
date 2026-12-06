# Evaluation architecture

Awaaz evaluation is a **separate layer** from production business logic. It wraps existing Vitest unit tests, the hostile HTTP suite (`tests/e2e/abuse.mjs`), Puppeteer flows, production `recordCall` metrics, and new labelled runners under `evals/`.

## Goals

Provide reproducible evidence that the system is correct, reliable, secure, safe, accessible, multilingual, economically measurable, scalable (in controlled environments), and operationally useful.

## Layout

```
evals/
  datasets/       labelled JSONL + manifests
  scenarios/      scenario definitions (workflow, security, demos)
  runners/        orchestrator, target guards, suite entrypoints
  metrics/        F1, retrieval@k, cost/latency helpers
  assertions/     deterministic predicates (lifecycle, authz)
  security/       abuse adapter + AI adversarial suite
  accessibility/  axe + keyboard harness
  performance/    local/staging load harness
  reports/        generated JSON (gitignored except fixtures)
  baselines/      committed thresholds / release gates
  config/         eval.config.ts
```

## Adapters

| Adapter | Source |
|---------|--------|
| Understanding | `lib/understand.ts` |
| Intake / workflow | `lib/intake.ts` |
| ADK agents | `lib/agents.ts` |
| Repair verify | `lib/verify.ts` |
| Knowledge | `lib/knowledge.ts` `searchDocs` (lexical rank — not embedding RAG) |
| Auth / lifecycle | `lib/auth.ts`, `lib/lifecycle.ts`, `lib/session.ts` |
| HTTP security | `tests/e2e/abuse.mjs` |
| Journeys | `tests/e2e/flows.mjs` |
| Cost / latency | `lib/gemini.ts` `recordCall`, `lib/stats.ts`, `lib/pricing.ts` |

## Execution environments

| Env | How | Notes |
|-----|-----|-------|
| `unit` | No network | Lifecycle, metrics math, local redact |
| `local` | `EVAL_BASE=http://127.0.0.1:3000` | Default |
| `staging` | Custom `EVAL_BASE` | Controlled load / Gemini |
| `prod` | Live Cloud Run | **Refused** unless `EVAL_ALLOW_PROD=1` |

## Reporting flow

Runners → `evals/reports/<suite>-latest.json` → `eval:scorecard` → `scorecard.json` + markdown. Missing suites remain `not_run`. **Never fabricate results.**

## Judge surface

`/eval` (reviewer-pass gated) reads published report fixtures / latest reports and demos scenarios A–H without inventing pass rates.
