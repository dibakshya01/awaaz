# User personas — Awaaz

**Last updated:** 6 December 2026  
**Evidence:** Product journeys inferred from routes and copy in `app/`, `components/`, and [`WHAT_WE_ARE_BUILDING.md`](../WHAT_WE_ARE_BUILDING.md). Technical controls referenced where they exist in code.

---

## Persona summary

| ID | Persona | Primary surface | Auth model |
|----|---------|-----------------|------------|
| P1 | Resident reporter | `/report`, `/citizen` | Anonymous device hash; optional login |
| P2 | Resident live help seeker | `/talk`, Live (Ravi/Asha) | Same as P1 |
| P3 | Ward pulse participant | `/pulse` | Same as P1 |
| P4 | Municipal officer (queue) | `/control` (Queue) | Officer session + org |
| P5 | Municipal supervisor / admin | `/control` | **implemented** expanded roles in session; **needs staging** full AuthZ wiring via `assertCan` |
| P6 | Campaign respondent | `/campaigns` | Citizen hash |
| P7 | Demo / judge reviewer | Pass-gated flows | Reviewer pass (`hasPass`) |

---

## P1 — Priya, multilingual resident reporter

**Who:** 34, Kolkata, Hindi–English code-mix, smartphone PWA, low patience for forms.

**Goals:** Report pothole / water / sanitation once; know it was heard; optional photo; no app install.

**Behaviors:** Voice-first on `/report`; may switch to typing; uses header language; may open **Accessibility** (large text, high contrast, reduce motion) — **verified implemented** in `components/A11yPrefs.tsx` wired in `components/Shell.tsx`.

**Pain points:** English-only civic apps; unclear ward; fear of sharing phone number (DLP redaction **verified implemented** in intake via `lib/safety.ts`).

**Success metrics:** Ticket created with grievance ID; spoken acknowledgement; priority visible on Pulse.

**Technical touchpoints:** `POST /api/grievance` → `intake()`; magic-byte uploads (`lib/form.ts` — **tested locally** in `tests/security-foundations.test.ts`).

---

## P2 — Arjun, status and Q&A via voice

**Who:** 28, checks ticket status while commuting.

**Goals:** “Where is my complaint?” without reading tables; municipal FAQs.

**Behaviors:** `/talk` Gemini Live; tools `my_reports`, `municipal_help`, `search_knowledge`.

**Constraints:** Live tools scoped by `tenantId` in `runTool` — **verified implemented** (`lib/livetools.ts`). Mutations require confirm tokens for listed tools — **verified implemented** (`lib/security/confirm.ts`, `/api/live/confirm`, `server.mjs`).

---

## P3 — Lakshmi, ward pulse supporter

**Who:** 41, supports neighbours’ issues (“me too”), objects to bogus closures.

**Goals:** See clustered ward issues; one support per cluster; object only on own ticket in objection window.

**Behaviors:** `/pulse`; `me_too`, `object_to_closure` (latter **confirm-required** — **verified implemented**).

---

## P4 — Neel, control-room officer

**Who:** Municipal engineer, works priority queue daily.

**Goals:** Triage by severity × cluster; move tickets Routed → In progress → Resolved with proof photo.

**Behaviors:** `/control` Queue; voice command via Live officer persona; **Confirm** in UI before state changes.

**Security expectations:** Model cannot authorize transitions — **verified implemented** (`policyTransition` rejects `actor: "model"`). Identical before/after photo blocked — **verified implemented** (`identicalMediaForbidden` in `lib/actions.ts`).

---

## P5 — Supervisor / auditor (emerging)

**Who:** Ward supervisor or compliance auditor.

**Goals:** Metrics, audit trail, cross-ward visibility within **one municipality only**.

**Session:** Roles `supervisor`, `admin`, `auditor` on `Session` — **verified implemented** (`lib/session.ts`).

**Gap:** Central `assertCan` in `lib/authorize.ts` — **implemented**; **wired** on ticket list, expanding to remaining routes; **needs staging** for full zero-trust alignment.

---

## P6 — Campaign respondent

**Who:** Citizen answering a voice campaign (water shutdown, vaccination).

**Goals:** Hear question in local language; respond briefly.

**Behaviors:** `answer_campaign`; public campaign text screened — **verified implemented** (`screen(..., publicContent)` in safety layer).

---

## P7 — Demo reviewer / judge

**Who:** Hackathon judge or municipal pilot lead.

**Goals:** Fast path through citizen + officer flows without production credentials.

**Behaviors:** Demo auth on `/login`; `DEFAULT_TENANT` / `pilot` tenant — **verified implemented** (`lib/tenant.ts`).

---

## Accessibility persona overlay (all personas)

| Need | Control | Status |
|------|---------|--------|
| Larger text | `data-a11y-large` + CSS | **verified implemented** |
| Higher contrast | `data-a11y-contrast` | **verified implemented** |
| Reduce motion | `data-a11y-motion` | **verified implemented** |
| Screen reader | Partial landmarks/labels on A11y panel | **needs staging** (manual VoiceOver/TalkBack per `evals/accessibility/run-axe.ts`) |
| Keyboard-only reporting | Form paths exist | **needs staging** (automated keyboard suite optional in eval) |

---

## Out of scope (honest)

- Dedicated mobile native apps — **not implemented** (PWA only).
- Per-citizen account recovery flows — **partial** (session + device hash).
- Multi-municipality citizen roaming (one tenant per session) — **verified implemented** server-side tenant on session; **needs staging** for production tenant provisioning UX.