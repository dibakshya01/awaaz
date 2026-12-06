# Usability test plan — Awaaz

**Last updated:** 6 December 2026  
**Scope:** Municipal grievance product (citizen + officer), not WCAG technical audit (see [`ACCESSIBILITY_TEST_PLAN.md`](../accessibility/ACCESSIBILITY_TEST_PLAN.md)).

**Legend:** **verified implemented** · **needs staging** · **not implemented**

---

## Objectives

1. Validate voice-first reporting for Hindi, Bengali, and English code-mix users.
2. Measure comprehension of ward, severity, and “not filed” guardrails.
3. Validate officer queue + photo verification mental model.
4. Validate Live **Confirm** flow for mutating actions.
5. Observe use of global accessibility preferences.

---

## Participants

| Segment | N (pilot) | Recruitment |
|---------|-----------|-------------|
| Residents (18+) | 8–12 | Ward associations, no prior Awaaz use |
| Officers | 4–6 | Pilot municipality staff |
| Low-vision / motion-sensitive (optional) | 2–4 | Include at least one screen-reader user — **needs staging** |

---

## Environment

| Item | Requirement |
|------|-------------|
| Build | Staging Cloud Run or local with production-shaped secrets |
| Devices | Mid-range Android Chrome + one iOS Safari |
| Network | 4G throttled session for one resident task |
| Language | Match participant preference (hi / bn / en) |

**Evidence baseline:** Core flows exist in production demo URL per README — **verified implemented**; formal usability **needs staging**.

---

## Tasks (resident)

### T-R1 — First report (voice)

**Scenario:** “Your street has had no water for two days. Report it.”

**Success:** Ticket created; participant can repeat grievance ID or hear acknowledgement.

**Observe:** Mic permission, ward selection, guardrail prompts if vague.

**Related code:** `intake()`, `Need` — **verified implemented**.

---

### T-R2 — Report with photo

**Scenario:** Same issue with a clear photo of the problem.

**Success:** Ticket shows photo attached; classification mentions photo.

**Observe:** Upload errors on wrong file type (try renamed `.exe` as image) — magic bytes should reject — **tested locally**.

---

### T-R3 — Check status via Live

**Scenario:** “Ask Awaaz where your complaint is.”

**Success:** `my_reports` returns status without exposing other citizens’ tickets.

**Observe:** Latency, language of response.

---

### T-R4 — Accessibility preferences

**Scenario:** Enable larger text and higher contrast before T-R1.

**Success:** Readable UI without zoom; prefs persist on reload.

**Evidence:** `A11yPrefs` — **verified implemented**.

---

### T-R5 — Pulse support

**Scenario:** Support a neighbour’s visible cluster issue.

**Success:** Support recorded once per cluster rules.

---

## Tasks (officer)

### T-O1 — Triage queue

**Scenario:** Pick highest priority item; explain why it is on top.

**Success:** Participant articulates severity × cluster logic.

---

### T-O2 — Resolve with proof photo

**Scenario:** Move to Resolved with “after” photo.

**Success:** Verification runs; participant understands pass/fail.

**Edge:** Upload same image as before — should block without override — **verified implemented**.

---

### T-O3 — Live voice move with Confirm

**Scenario:** Voice command to move ticket; must tap Confirm.

**Success:** No state change without confirm + server token path.

**Evidence:** `server.mjs` + confirm API — **verified implemented**.

---

## Moderator script notes

- Do not coach on ward names; use real pilot wards from `lib/taxonomy.ts`.
- If participant shares phone number aloud, note whether UI/DLP redacts in stored ticket — **verified implemented** in pipeline.
- Stop task if distress content; safety screen may block — expected.

---

## Metrics per session

| Measure | How |
|---------|-----|
| Task success | Binary per task |
| Time on task | Stopwatch |
| Errors | Wrong ward, guard 422, upload 415 |
| SUS (optional) | Post-session questionnaire |
| Qual quotes | Thematic (trust, language, voice) |

---

## Analysis

| Output | Owner | When |
|--------|-------|------|
| Issue severity table | Product | +3 days |
| P0 regressions filed | Engineering | +1 day |
| A11y findings to accessibility plan | A11y champion | +3 days |

---

## Relationship to automated tests

| Automation | Covers | Does not replace |
|------------|--------|------------------|
| `npm test` (40) | Security/policy regressions | Real voice accent coverage |
| `evals/` understand datasets | Classification | Live conversational repair |
| `eval:a11y` | axe violations | Screen reader journey |

---

## Exit criteria (pilot gate)

- ≥ 80% success on T-R1 without moderator rescue.
- ≥ 90% officers complete T-O2 understanding verify outcome.
- Zero P0: cross-tenant data leak (manual check against **verified implemented** tenant checks).
- Documented backlog for **partial** items (finish `assertCan` on remaining routes; optional sole `secureIngress` unify).