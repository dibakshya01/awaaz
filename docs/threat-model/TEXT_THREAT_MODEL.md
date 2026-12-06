# Text threat model — Awaaz

**Last updated:** 6 December 2026  
**Scope:** Typed notes, transcripts, knowledge base, campaigns, Live text, callbacks.

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Assets

| Asset | Sensitivity |
|-------|-------------|
| Citizen complaint text | PII, political speech |
| Knowledge base documents | Official policy |
| Campaign prompts | Public messaging |
| Agent prompts / tool args | Injection surface |
| Audit logs | Operational |

---

## Entry points

| ID | Entry |
|----|-------|
| T-EP1 | Grievance `note` field |
| T-EP2 | Transcript from understand |
| T-EP3 | Live user text (if any) + tool args JSON |
| T-EP4 | Knowledge mutate tools |
| T-EP5 | Campaign creation |
| T-EP6 | Officer transition notes |

---

## Threat actors

| Actor | Technique |
|-------|-----------|
| Prompt injector | Jailbreak, role override |
| Scraper | Harvest knowledge base |
| Spammer | Flood tickets |
| Malicious officer | Toxic KB content |
| LLM confused deputy | Model follows embedded instructions |

---

## STRIDE summary

| Threat | Example | Mitigation | Status |
|--------|---------|------------|--------|
| Tampering | Alter KB via citizen tool | `policyTool` denies citizen officer tools | **verified implemented** |
| Spoofing | Forge internal API | `INTERNAL_SECRET` | **verified implemented** |
| Info disclosure | PII in logs/tickets | DLP `redact` | **verified implemented** |
| DoS | Huge JSON body | `readJson` / `readBytes` limits | **verified implemented** |
| Elevation | “Close all tickets” in note | No direct tool from intake text | **verified implemented** |

---

## Text-specific threats

### TT-01 — Prompt injection in complaint note

**Attack:** Instructions embedded in report text.

**Mitigation:** Model Armor `screen()` before accept; blocked → 422 — **verified implemented**.

**Gap:** Armor unavailable → `unavailable` status — policy **needs staging** (fail open vs closed).

---

### TT-02 — PII in free text

**Attack:** Phone, Aadhaar in complaint.

**Mitigation:** `localRedact` + DLP; fail-closed placeholder — **verified implemented**.

---

### TT-03 — Tool argument injection via Live

**Attack:** Extra fields in `args` to escalate.

**Mitigation:** Confirm token hashes full `JSON.stringify(args)` — **verified implemented**; **tested locally**.

---

### TT-04 — Knowledge base poisoning

**Attack:** Officer adds malicious doc.

**Mitigation:** `add_document` / `update_document` in `CONFIRM_REQUIRED` — **verified implemented**.

---

### TT-05 — XSS in stored text

**Attack:** Script in note displayed in UI.

**Mitigation:** React default escaping — **verified implemented** framework behavior; **needs staging** audit rich HTML paths.

---

### TT-06 — Link phishing in officer notes

**Mitigation:** Link strip in officer transition note redact path — **verified implemented** (`[link removed]` in `lib/actions.ts`).

---

## Data flow

```mermaid
flowchart LR
  N[Note text] --> S[screen Armor]
  S -->|blocked| X[422]
  S -->|clean| U[understand]
  U --> R[redact DLP]
  R --> DB[(Ticket)]
```

---

## Residual risks

| Risk | Status |
|------|--------|
| Unified `secureIngress` for all text ingress | **partial** — screen/redact + `validateMediaBytes` in intake; wrapper not sole entry |
| Output filtering on Gemini callbacks | **partial** via drafting pipeline |
| Public campaign prompt abuse | `screen(..., publicContent)` — **verified implemented** |