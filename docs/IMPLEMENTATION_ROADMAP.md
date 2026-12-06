# Implementation roadmap

Ordered phases matching the production transformation plan. Dependencies are sequential for security foundations; docs for threat models can parallelize with code.

| Phase | Focus | Depends on | Primary artifacts |
|-------|-------|------------|-------------------|
| 0 | Baseline docs | — | ARCHITECTURE_*, BASELINE_*, SECURITY_GAP_* |
| 1 | Product / a11y | 0 | Shell prefs, product/accessibility docs |
| 2 | Zero Trust / tenancy | 0 | `lib/tenant`, `lib/authorize`, `lib/audit`, store filters |
| 3 | Voice security | 2 | `audioType`, Confirm tokens, voice threat docs |
| 4 | Image security | 2 | Duplicate guard, image threat docs |
| 5 | Cross-modal | 3,4 | `lib/security/gateway`, cross-modal evals |
| 6 | Agents / workflow | 2,3 | registry, policy engine, versioned tickets |
| 7 | SAIF / MAESTRO | 2–6 | Mapping docs to real controls |
| 8 | Eval lab | 3–6 | Expanded `/eval`, gates A–L |
| 9 | Observability | 2 | Metric enrichment, FinOps docs |
| 10 | Reliability | 9 | Health/hedge policy, reliability docs |
| 11 | DevSecOps | 0 | CodeQL, Dependabot, Trivy, SBOM |
| 12 | Final verify | all | REMEDIATION_VERIFICATION, FINAL_ENGINEERING_REPORT |

## External blockers

- GCP ADC / project for Gemini understand/verify evals
- Running local server for abuse/e2e
- Staging project for load tests
- Reviewer pass for Control Room /eval demos in gated mode

## Acceptance honesty

"Done" means code + regression tests + docs with evidence labels — not production certification.