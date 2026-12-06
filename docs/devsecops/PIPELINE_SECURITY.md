# Pipeline security

**CI location:** `.github/workflows/`

---

## Workflows

| Workflow | Trigger | Purpose | Evidence |
|----------|---------|---------|----------|
| `eval.yml` | PR, push main, dispatch | Gate 1 code quality + eval suites; optional Gate 2 security / Gate 6 load | **verified** in repo |
| `codeql.yml` | PR, push main, weekly | JavaScript/TypeScript SAST | **implemented** (new) |
| `security-scan.yml` | PR, push main, weekly | Filesystem vuln scan + SBOM | **implemented** (new, fail-soft) |

---

## Gate 1 (mandatory on PR)

Steps from `eval.yml`:

- `npm ci`
- `npm run typecheck`
- `npm test`
- `npm run eval:unit`, `eval:workflow`, `eval:knowledge`, `eval:verify`, `eval:agents`, `eval:resilience`, `eval:a11y`, `eval:load`, `eval:scorecard`
- Upload `evals/reports/` artifact

**Evidence:** **verified** — matches user statement that npm test + typecheck pass (40 tests).

---

## Gate 2 (optional dispatch)

Requires secrets:

- `EVAL_BASE` — abuse + ai-security target
- `EVAL_ALLOW_PROD` — must not be `1` for routine CI (load job sets `"0"`)

**Label:** **needs staging** secret configuration.

---

## Secrets handling

| Secret | Use |
|--------|-----|
| `EVAL_BASE` | Remote abuse suite |
| `EVAL_STAGING_BASE` | Load harness |
| `EVAL_ALLOW_PROD` | Explicit prod eval opt-in |

No secrets committed — **verified** (policy).

---

## Branch protection (target)

Require Gate 1 + CodeQL + security-scan — **needs staging** GitHub org settings; not enforceable from repo alone.

---

## Local parity

```bash
npm ci && npm run typecheck && npm test && npm run eval:scorecard
```

Abuse against running server:

```bash
BASE=http://localhost:3210 npm run test:abuse
# or npm run eval:security with EVAL_BASE
```