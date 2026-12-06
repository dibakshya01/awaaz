# Accessibility test plan — Awaaz

**Last updated:** 6 December 2026  
**Pairs with:** [`WCAG_22_AA_ASSESSMENT.md`](WCAG_22_AA_ASSESSMENT.md), [`GIGW_30_ASSESSMENT.md`](GIGW_30_ASSESSMENT.md)

**Legend:** **verified implemented** · **tested locally** · **needs staging** · **not implemented**

---

## Goals

1. Verify global preference controls (large text, high contrast, reduce motion).
2. Find WCAG 2.2 AA blockers on core citizen and officer journeys.
3. Produce evidence for release Gate 5 (no critical automated blockers when suite run).
4. **Not** claim full WCAG compliance from automation alone.

---

## In-scope URLs

| URL | Journey |
|-----|---------|
| `/` | Marketing, theme toggle, A11y |
| `/report` | Primary intake |
| `/citizen`, `/talk` | Citizen hub, Live entry |
| `/pulse` | Ward issues |
| `/control` | Officer queue |
| `/login` | Auth |

**Base URL:** `EVAL_BASE` env — **needs staging** for official run.

---

## Test layers

### Layer 1 — Built-in product controls

| Test ID | Procedure | Expected | Status |
|---------|-----------|----------|--------|
| A11Y-001 | Enable larger text, reload | `html[data-a11y-large="1"]`, readable body | **verified implemented** |
| A11Y-002 | Enable high contrast | Dark/light contrast tokens swap | **verified implemented** |
| A11Y-003 | Enable reduce motion | No CSS animations | **verified implemented** |
| A11Y-004 | A11y button | `aria-expanded`, `aria-controls`, dialog label | **verified implemented** |

### Layer 2 — Automated (axe)

| Test ID | Command | Expected | Status |
|---------|---------|----------|--------|
| A11Y-AXE | `npm run eval:a11y` | Report in `evals/reports/` | **tested locally** optional; axe install optional |
| A11Y-POLICY | Suite scenario | Documents manual AT requirement | **verified implemented** |

Dependencies: `axe-core`, `puppeteer-core` — install for full run per `run-axe.ts`.

### Layer 3 — Keyboard

| Test ID | Procedure | Expected | Status |
|---------|-----------|----------|--------|
| A11Y-KB-01 | Tab through `/report` submit without mouse | Focus visible, submit reachable | **needs staging** |
| A11Y-KB-02 | Open/close A11y panel with keyboard | No trap | **needs staging** |
| A11Y-KB-03 | Operate header citizen/city switch | Activatable | **needs staging** |

Scenario stub in `run-axe.ts` when axe missing — **verified implemented**.

### Layer 4 — Assistive technology (manual)

| Test ID | AT | Journey | Status |
|---------|----|---------|--------|
| A11Y-AT-01 | VoiceOver (iOS Safari) | Report with text | **needs staging** |
| A11Y-AT-02 | TalkBack (Android Chrome) | Report with text | **needs staging** |
| A11Y-AT-03 | NVDA (Windows Chrome) | Control queue read | **needs staging** |
| A11Y-AT-04 | VoiceOver | A11y prefs | **needs staging** |

### Layer 5 — Cognitive / language

| Test ID | Procedure | Expected | Status |
|---------|-----------|----------|--------|
| A11Y-LANG-01 | Hindi UI report | Labels match language | **needs staging** |
| A11Y-COG-01 | Error when ward missing | Plain language 422 | **verified implemented** (`Need`) |

---

## Regression integration

| Trigger | Action |
|---------|--------|
| PR touching `components/Shell.tsx`, `A11yPrefs.tsx`, `globals.css` | Run `npm run eval:a11y` if deps present |
| Release candidate | Full Layer 2–4 on staging |

CI: `.github/workflows/eval.yml` includes `eval:a11y` — **verified implemented**.

---

## Defect severity

| Severity | Definition | Release |
|----------|------------|---------|
| Critical | Blocks complete report or login with AT | Block |
| High | WCAG A failure on core path | Block |
| Medium | AA on secondary page | Fix or document |
| Low | Cosmetic focus | Backlog |

---

## Evidence template

```
Test ID:
Date:
Build / commit:
Tester:
Environment:
Steps:
Expected:
Actual:
Screenshots / recording:
Verdict: Pass | Fail
```

Store manual AT recordings outside repo (privacy); link from municipal pilot folder.

---

## Known limitations (honest)

| Item | Status |
|------|--------|
| Gemini Live custom UI semantics | **needs staging** manual review |
| Map component (`WorldMap`) | **needs staging** text alternative |
| Skip navigation | **not implemented** |
| Telemetry on A11y adoption | **not implemented** |