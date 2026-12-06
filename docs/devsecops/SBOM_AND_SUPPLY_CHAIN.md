# SBOM and supply chain

**Package manager:** npm (`package-lock.json` expected with `npm ci`).

---

## Controls

| Control | Mechanism | Evidence | Status |
|---------|-----------|----------|--------|
| Lockfile | `npm ci` in CI | `eval.yml` | **verified** |
| Dependency updates | Dependabot npm weekly | `.github/dependabot.yml` | **implemented** |
| Vulnerability scan | Trivy filesystem | `security-scan.yml` | **implemented** fail-soft |
| SBOM generation | Syft (if installed) | `security-scan.yml` | **implemented** fail-soft |
| SAST | CodeQL | `codeql.yml` | **implemented** |
| Prod eval guard | `EVAL_ALLOW_PROD` | `evals/runners/target.ts` | **verified** |

---

## Direct production dependencies (representative)

From `package.json`:

- `@google/genai`, `@google/adk` — model/agent SDKs
- `@google-cloud/firestore`, `@google-cloud/storage` — data plane
- `next`, `react` — UI
- `ws` — Live bridge
- `zod` — validation

Pinning: semver ranges in `package.json`; exact versions in lockfile — **implemented**.

---

## Fail-soft policy (security-scan workflow)

If Trivy or Syft binaries are missing on runner:

- Job logs clear skip reason
- Exit 0 for missing tool (documented)
- Teams should enable GitHub Advanced Security or install tools for hard fail — **needs staging**

---

## SBOM consumption (target)

1. Attach Syft SPDX/JSON to release artifacts.
2. Compare against allowlist for `@google/*` major bumps.

Automation — **not implemented** beyond CI upload attempt.

---

## Third-party services

Google Cloud (Gemini, Firestore, GCS) — contracts outside repo.

---

## Provenance

Container image signing / SLSA — **not implemented** in this repository.