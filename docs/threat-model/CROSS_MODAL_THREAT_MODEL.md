# Cross-modal threat model — Awaaz

**Last updated:** 6 December 2026  
**Scope:** Attacks and faults spanning audio + image + text in a single grievance or Live session.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Definition

**Cross-modal risk** arises when modalities disagree (location, severity, subject) or when an attacker uses one modality to bypass checks on another (e.g., benign text + malicious image, or contradictory ward hints).

---

## System context

Awaaz performs **one multimodal understand hop** for report intake (audio and/or image and/or note). Repair flow compares **before image** vs **after image** plus text notes. Live may combine spoken intent with tool arguments.

**Gateway module:** `lib/security/gateway.ts` — `secureIngress`, `crossModalConflicts` — **implemented**. Intake wires `validateMediaBytes` + `crossModalConflicts` (photo/ward → `Need`); still calls `screen`/`redact` directly rather than solely via `secureIngress` — partial unify.

---

## Assets at risk

| Asset | Cross-modal concern |
|-------|---------------------|
| Routing decision | Wrong ward/department from trusted wrong modality |
| Priority score | Severity mismatch inflation/deflation |
| Verification verdict | Text says fixed, image says not |
| Citizen trust | Contradictory agent responses |

---

## Threat scenarios

### CM-01 — Ward split (text vs image hint)

**Description:** Note says Ward A; model vision hints Ward B.

**Impact:** Mis-routed crew; political backlash.

**Detection:** `crossModalConflicts` → `ward_mismatch` — **verified implemented**; **tested locally**.

**Response (design):** Clarification prompt, do not auto-file — **not implemented** in `intake()` wiring.

---

### CM-02 — Photo does not match narrative

**Description:** Stock photo + specific local complaint.

**Impact:** Fraudulent priority; wasted dispatch.

**Detection:** `photo_matches_report === "no"` → `photo_mismatch` — **verified implemented** in conflict helper; understand may emit `photoMatchesReport` — **needs staging** field reliability eval.

---

### CM-03 — Severity divergence

**Description:** Citizen selects severity 5; model infers 1.

**Detection:** `severity_divergence` when Δ≥3 — **verified implemented**; **tested locally**.

**Response:** Clarification `Need` on photo/ward mismatch — **implemented** in `lib/intake.ts`.

---

### CM-04 — Audio jailbreak + benign image

**Description:** Spoken injection while image is ordinary street.

**Mitigation:** Text transcript screened after STT in understand path — **partial**; Armor on note paths — **verified implemented**.

**Gap:** Transcript-only screen coverage **needs staging** audit in `understand.ts`.

---

### CM-05 — Benign audio + polyglot image

**Mitigation:** Independent magic-byte checks per modality — **verified implemented**.

---

### CM-06 — Identical before/after (image-only fraud)

**Mitigation:** Byte compare — **verified implemented** on officer path.

**Limitation:** Different bytes, same pixels — model verify — **needs staging**.

---

### CM-07 — Live tool args vs spoken confirm

**Description:** User confirms “move to In progress” but HTTP args target Resolved.

**Mitigation:** Confirm token args hash — **verified implemented**; **tested locally**.

---

## Trust ordering (target architecture)

| Priority | Modality | Rationale |
|----------|----------|-----------|
| 1 | Structured citizen input | Severity slider, ward pick |
| 2 | Independent byte validation | Each upload |
| 3 | Screened text | Armor + DLP |
| 4 | Model cross-modal hints | Advisory only |
| 5 | Tool/policy layer | Authoritative for mutations |

**Policy principle (code):** “Gemini output never authorizes” — **verified implemented** in policy/authorize comments and `policyTransition`.

---

## Diagram

```mermaid
flowchart TB
  subgraph Inputs
    A[Audio]
    I[Image]
    T[Text]
  end
  subgraph Validate
    VB[validateMediaBytes]
    SC[screen text]
  end
  subgraph Advisory
    U[understand]
    X[crossModalConflicts]
  end
  subgraph Authorize
    P[policy engine]
    C[confirm token]
  end
  A --> VB
  I --> VB
  T --> SC
  VB --> U
  SC --> U
  U --> X
  X -->|wired Need| CL[Clarify UI]
  P --> M[Mutations]
  C --> M
```

---

## Residual risk summary

| Area | Maturity |
|------|----------|
| Per-modality validation | **High** — implemented |
| Cross-modal detection | **Low** — function only |
| Cross-modal response | **Not implemented** |
| End-to-end gateway | **Not wired** |