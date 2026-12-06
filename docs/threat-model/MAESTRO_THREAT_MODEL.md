# MAESTRO threat model (Awaaz)

**Method:** MAESTRO layers L1–L7 applied to the modular monolith (`server.mjs` + Next on Cloud Run).  
**Evidence labels:** `verified` | `implemented` | `tested locally` | `needs staging` | `not implemented`

Related: [TRUST_BOUNDARIES.md](./TRUST_BOUNDARIES.md), [ASSET_INVENTORY.md](./ASSET_INVENTORY.md), [RISK_REGISTER.md](./RISK_REGISTER.md).

---

## L1 — Application / business logic

| Threat | Control | Tests | Evidence | Residual risk |
|--------|---------|-------|----------|---------------|
| Citizen closes ticket illegally | Lifecycle + removed citizen-close route | abuse: old confirm route 404 | **implemented** | Objection window timing relies on periodic `/api/stats` |
| Officer sets `Closed` | Policy: only auto-close | `policyTransition` unit test | **verified** | Misconfigured cron **needs staging** |
| Forged state via model | `actor === "model"` denied | unit + ai-adversarial scenarios | **verified** | Classification bias remains |
| Cross-citizen ticket access | `assertCan` + citizenHash match | abuse scenarios | **tested locally** when abuse run | Staging tenant matrix **needs staging** |

---

## L2 — API / HTTP surface

| Threat | Control | Tests | Evidence | Residual risk |
|--------|---------|-------|----------|---------------|
| Anonymous officer APIs | `requireOfficer` / 401 | abuse anonymous loops | **implemented** | New routes must opt in |
| CSRF on mutating auth | Origin checks on sensitive routes | abuse cross-site login | **implemented** | Not all POSTs may check origin |
| IDOR ticket/media | Tenant + citizen checks | `assertSameTenant`, authorize | **implemented** | Not every route uses `assertCan` yet |
| Oversized bodies | 413 limits | abuse oversized json/upload | **implemented** | Edge proxy limits assumed |

---

## L3 — Session & identity

| Threat | Control | Tests | Evidence | Residual risk |
|--------|---------|-------|----------|---------------|
| Forged session cookie | HMAC signed cookie | abuse forged cookie | **implemented** | Secret compromise = full forge |
| Demo officer without pass | Gated demo + pass cookie | abuse when `gate.gated` | **implemented** | Config-dependent |
| Citizen identity leak in URLs | `x-citizen-id` after WS hello | `server.mjs` comment | **implemented** | Logs must not record cid |

---

## L4 — Multimodal & content

| Threat | Control | Tests | Evidence | Residual risk |
|--------|---------|-------|----------|---------------|
| HTML/SVG as image | Magic-byte `imageType` | unit + abuse 415 | **verified** | Polyglot files **needs staging** |
| Fake audio MIME | Byte sniff + gateway | unit WAV/HTML | **verified** | Claimed MIME fallback path remains |
| Prompt injection in complaint | Model Armor + classify-only prompts | ai-adversarial suite | **implemented** | Novel jailbreaks |
| Cross-modal ward lie | `crossModalConflicts` | unit + intake `Need` | **verified** / **wired** | Severity divergence still advisory |
| Same-image “repair” | `identicalMediaForbidden` | unit + verify-repair eval | **verified** | Semantic duplicates not byte-identical |

---

## L5 — Agents, tools & Live voice

| Threat | Control | Tests | Evidence | Residual risk |
|--------|---------|-------|----------|---------------|
| Tool call without human confirm | `verifyConfirmToken` on `/api/live/tool` | unit + WS token fetch in `server.mjs` | **verified** | Direct HTTP with internal secret + officer session still dangerous if confirm skipped — mitigated by token |
| Citizen invokes officer tools | `policyTool` | registry metadata | **implemented** | Officer using citizen tools allowed by policy comment |
| Internal route exposure | `x-internal` secret | abuse 404 without secret | **implemented** | Secret in same process as bridge |
| WS flood | Session caps, per-IP upgrade limit | `server.mjs` constants | **implemented** | Multi-instance aggregate cap |

---

## L6 — Data platform (Firestore / GCS)

| Threat | Control | Tests | Evidence | Residual risk |
|--------|---------|-------|----------|---------------|
| Cross-tenant data read | `tenantId` filter on list | unit tenant default | **implemented** | Direct `getTicket` IDOR if tenant not checked on route — route audit **needs staging** |
| PII in storage | DLP redact fail-closed | README + `lib/safety.ts` | **implemented** | Redaction errors block path — verify in staging |
| Media path traversal | `mediaPath(tenantId, ticketId, name)` | tenant helper | **implemented** | GCS IAM **not implemented** in repo |

---

## L7 — Supply chain, CI & operations

| Threat | Control | Tests | Evidence | Residual risk |
|--------|---------|-------|----------|---------------|
| Vulnerable dependencies | Dependabot + npm audit in pipeline | `.github/dependabot.yml`, `security-scan.yml` | **implemented** (new) | Fail-soft on missing scanners |
| Secret in image | Env at runtime | Cloud Run pattern (docs) | **needs staging** | `INTERNAL_SECRET` auto on dev boot |
| Unauthorized prod eval | `EVAL_ALLOW_PROD` guard | `evals/runners/target.ts` | **verified** | Human process |
| No SAST historical | CodeQL workflow | `.github/workflows/codeql.yml` | **implemented** (new) | First green run **needs staging** |

---

## Attack narratives (condensed)

1. **Injection → close ticket:** Blocked at policy (model cannot transition) + intake does not grant `Closed` (ai-adversarial). **Residual:** misleading classification.
2. **Voice social-engineering confirm:** WS asks human tap then server issues token; HTTP rejects mismatched args. **Residual:** user taps confirm on wrong summary.
3. **Cross-municipality officer:** `listTickets` filtered when `tenantId` passed; session defaults `pilot`. **Residual:** routes that omit tenant filter.
4. **Compromised dependency:** Mitigated by Dependabot + scans (Phase 11). **Residual:** zero-day before advisory.

---

## Measurement gap

No production attack metrics are claimed. SLO and abuse pass rates are **targets** or **local-only** unless a dated report exists in `evals/reports/` with explicit `EVAL_BASE`.