# Risk register

**Format:** ID, risk, likelihood, impact, controls, test IDs, evidence label, residual.

Likelihood/impact: qualitative (L/M/H). No numeric scores invented.

---

| ID | Risk | L | I | Controls | Test / gate | Evidence | Residual |
|----|------|---|---|----------|-------------|----------|----------|
| R-01 | Prompt injection causes unauthorized ticket mutation | M | H | Policy denies model transitions; confirm tokens for mutating tools | `security-ai-adversarial`, Gate C / G | **verified** (unit+eval design) | User confirms wrong action |
| R-02 | Confirm bypass on tool execution | L | H | HTTP `verifyConfirmToken`; WS fetches token after UI confirm | `tests/security-foundations.test.ts`, `app/api/live/tool/route.ts` | **verified** | Stolen token within 120s |
| R-03 | Cross-tenant data disclosure | M | H | `tenantId` on tickets; `listTickets` filter; `assertSameTenant` on some routes | Gate G / abuse (extend) | **implemented** | Routes missing tenant check |
| R-04 | IDOR on ticket/media | M | H | `assertCan`, citizenHash match | abuse.mjs | **tested locally** when abuse run | Staging matrix **needs staging** |
| R-05 | Malicious upload (XSS via image) | L | H | Magic-byte validation, CSP on media | abuse 415 cases, unit MIME | **verified** | Novel polyglots |
| R-06 | Fake repair evidence | M | M | Byte-identical block; Gemini verify; override audited | verify-repair eval, policy unit | **verified** policy; model **needs staging** | Non-identical unrelated photo |
| R-07 | WS DoS | M | M | MAX_SESSIONS, per-IP upgrade limit | manual / load eval | **implemented** | Multi-instance |
| R-08 | Credential stuffing | M | M | Login rate limit (local abuse) | abuse LOCAL block | **tested locally** | Captcha **not implemented** |
| R-09 | Dependency CVE | M | M | Dependabot, security-scan, CodeQL | Gate L | **implemented** (workflows new) | Zero-day |
| R-10 | Global hedge data residency | L | M | Hedged parallel only after 3.5s delay | ADR 003 | **implemented** | Content may hit global endpoint |
| R-11 | Audit tampering | L | M | Audit writes | — | **implemented** | Immutable log **not implemented** |
| R-12 | Eval accidentally hits production | L | H | `assertSafeTarget`, `EVAL_ALLOW_PROD` | `evals/runners/target.ts`, CI `EVAL_ALLOW_PROD: "0"` | **verified** | Mis-set secret in manual run |
| R-13 | Supervisor/auditor role confusion | M | L | `assertCan` role matrix | — | **implemented** | Fine-grained dept scope **not implemented** |
| R-14 | Per-instance rate limit bypass | M | L | Documented acceptance | — | **accepted** | WAF / shared RL **needs staging** |
| R-15 | SLO unknown in production | H | M | SLO doc targets only | Gate F | **not implemented** measurement | Operate blind until probes |

---

## Review cadence

- **Per release:** Gates 1–6 + A–L in [RELEASE_GATES.md](../evaluation/RELEASE_GATES.md)
- **Quarterly:** Reconcile with `docs/SECURITY_GAP_ASSESSMENT.md` (note: some gaps remediated in code since writing)

---

## Open items → owners (engineering)

| ID | Action | Priority |
|----|--------|----------|
| R-03 | Add cross-tenant abuse scenarios to `tests/e2e/abuse.mjs` | P1 |
| R-11 | Immutable audit sink design | P2 |
| R-15 | Staging latency/error budget probes | P1 |