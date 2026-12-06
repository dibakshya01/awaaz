# Secure SDLC

**Project:** Awaaz (`/Users/smac/Documents/awz`)  
**Runtime:** Node ≥20, Next 16, Cloud Run modular monolith.

---

## Phases

| Phase | Activity | Artifact / tool | Evidence |
|-------|----------|-----------------|----------|
| Plan | Threat model MAESTRO L1–L7 | `docs/threat-model/*` | **implemented** (this delivery) |
| Design | ADRs for tenancy, confirm, hedge | `docs/adr/*` | **implemented** |
| Implement | Policy engine, gateway, RBAC types | `lib/policy`, `lib/security`, `lib/authorize` | **verified** tests |
| Verify | Vitest + eval harness | `npm test`, `evals/` | **tested locally** 40 tests; Gate 1 CI |
| Release | Release gates A–L | `docs/evaluation/RELEASE_GATES.md` | **implemented** |
| Operate | SLO targets, audit | `docs/observability/*` | **needs staging** measurement |

---

## Security requirements (non-negotiable)

1. LLM output never grants authorization — `lib/policy/engine.ts`, `lib/authorize.ts`.
2. Mutating Live tools require confirm capability token on HTTP execution.
3. Production eval targets require `EVAL_ALLOW_PROD=1`.
4. No fabricated metrics in scorecards (`evals/runners/scorecard.ts` design).

---

## Roles

| Role | RBAC in code | Evidence |
|------|--------------|----------|
| citizen | File, object, voice tools | `lib/session.ts` |
| officer | Queue, transitions | `requireOfficer` |
| supervisor | Staff + audit.read | `lib/authorize.ts` |
| admin | Staff + audit.read | same |
| auditor | audit.read | same |

Department-scoped roles — **not implemented**.

---

## Code review checklist

- [ ] New API route: session + tenant + `assertCan` where applicable
- [ ] New tool: registered in `lib/tools/registry.ts`, confirm flag correct
- [ ] User content: screen/redact path
- [ ] No secret or PII in eval fixtures
- [ ] Eval suite updated if behavior changes

---

## Exceptions

Security gate waivers require documented approver — process **needs staging** in org policy; repo enforces via `RELEASE_GATES.md` text only.