# Evaluation strategy

## Principles

1. **Every product claim needs a method.** Latency/cost claims use `recordCall`; security claims use invariant tests; classification claims use labelled datasets.
2. **Deterministic first.** Authorization, lifecycle, idempotency, and schema checks never depend on an LLM judge.
3. **No fabricated numbers.** Scorecard cells without a run are `not_run`.
4. **Synthetic data by default.** No production citizen PII in datasets.
5. **Feature → eval before done.** New major features add scenarios/datasets before completion.
6. **Production is sacred.** Adversarial and load suites default away from the live demo.

## Technique map

| Technique | Use for |
|-----------|---------|
| Deterministic | AuthZ, transitions, tenant isolation, budgets, API status codes |
| Model-based vs ground truth | Classification, ward/language, summaries |
| Human evaluation | Native language quality, repair photos, a11y journeys |
| Adversarial | Injection, jailbreaks, agent abuse, DoW |
| Statistical | Report n and avoid significance claims on tiny samples |

## Priority order

1. Critical security invariants  
2. End-to-end complaint workflow  
3. AI classification quality  
4. Multilingual evaluations  
5. Agent security  
6. Accessibility  
7. Performance (controlled)  
8. Cost  
9. Reliability  
10. Business outcomes  

## Model-as-judge policy

Calibrate against human-reviewed samples. Repair evidence GT is **human**. Raw model `confidence` is **not** a calibrated probability until validated.
