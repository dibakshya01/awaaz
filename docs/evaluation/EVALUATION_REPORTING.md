# Evaluation reporting

## Suite report schema

Each runner writes `evals/reports/<suiteId>-latest.json`:

- `suiteId`, `title`, `meta` (`environment`, `baseUrl`, `gitSha`, `startedAt`, `synthetic`)
- `finishedAt`, `scenarios[]`, `summary`, optional `metrics`, `limitations[]`

Scenario fields: `scenarioId`, `category`, `name`, `verdict` (`pass|fail|skip|not_run|error`), evidence, latency, cost, severity, residual risk.

## Scorecard cell

| Field | Meaning |
|-------|---------|
| current | Measured value or null |
| target | Goal |
| sampleSize | n or null |
| measuredAt | ISO timestamp or null |
| methodology | How it was measured |
| pass | true/false/null |
| trend | up/down/flat/unknown/not_run |
| evidenceRef | Path to suite report |
| limitations | Caveats |

## Rules

1. Do not blend a single aggregate that hides a zero-tolerance security fail.  
2. Distinguish **recorded run** vs **fixture/historical** in the judge UI.  
3. CI publishes scorecard artifacts; PRs always run Gate 1.

## Commands

```bash
npm run eval:unit
npm run eval:security          # needs EVAL_BASE
npm run eval:understand        # needs ADC / Gemini
npm run eval:scorecard
npm run eval:all               # safe suites; skips prod
```
