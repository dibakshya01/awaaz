# Awaaz — what, why, and how we are building

**Tagline:** Say it, and it gets fixed.

**Team:** Zero Trust on the rocks  
**Program:** [Build with Google Gemini](https://hack2skill.com/event/buildwithgemini/) — Open Innovation: Real-World Voice AI  
**Repository:** https://github.com/dibakshya01/awaaz  
**Live demo:** https://awaaz-912923310481.asia-south1.run.app  
**Demo video:** https://youtu.be/Hl_qf4NBPG4  

---

## Table of contents

1. [Executive summary](#executive-summary)
2. [Why we are building this](#why-we-are-building-this)
3. [What we are building](#what-we-are-building)
4. [Who it is for](#who-it-is-for)
5. [How it works (product loop)](#how-it-works-product-loop)
6. [How we are building it (technical)](#how-we-are-building-it-technical)
7. [Voice and AI surfaces](#voice-and-ai-surfaces)
8. [Security and governance](#security-and-governance)
9. [Business model](#business-model)
10. [What we have measured](#what-we-have-measured)
11. [Prototype limits and roadmap](#prototype-limits-and-roadmap)
12. [How to run, test, and ship](#how-to-run-test-and-ship)
13. [Team resources and links](#team-resources-and-links)

---

## Executive summary

**Awaaz** is a voice-first civic grievance platform for Indian cities. A resident describes a problem in **English, Hindi, Bengali** (or a mix); **Google Gemini** understands the audio (and optional photo) in a **single multimodal hop**; **Agent Development Kit (ADK) agents** route the case to the right department; municipal officers work a **priority queue** in the **Control Room**; **Gemini verifies repair photos**; the citizen receives **spoken updates** in their language and has **48 hours to object** if the fix is not real. Reporting requires **no app store download and no login**.

For municipalities, Awaaz is **software as a service**: one installable web front door, agent-assisted dispatch, voice campaigns, a searchable knowledge base, and **per-call latency and cost visibility** on Gemini Live.

---

## Why we are building this

### The problem

| Stakeholder | Pain |
|-------------|------|
| **Citizens** | Complaint channels are form-heavy, English-biased, and opaque. Follow-up is manual. Low literacy and multilingual reality are afterthoughts. |
| **Municipalities** | Intake is fragmented (phone, walk-in, social media). Triage is slow. Priority is subjective. Proof of resolution is weak. Citizens dispute closures without audit trails. |
| **Both** | Trust breaks when people report once and never hear back, or when cities close tickets without evidence. |

### Why now

- **Gemini multimodal audio** removes a separate speech-to-text pipeline: lower latency, simpler architecture, better handling of code-mixed Indian languages.
- **Gemini Live** enables natural back-and-forth (status, Q&A, “me too”, officer voice ops) with **server-side tools** and human confirmation on state changes.
- **Model Armor + DLP** make it feasible to run real citizen audio and text in production-shaped governance, not a demo that leaks PII or follows jailbreaks.
- **PWA / mobile web** reaches citizens without app-store friction—a requirement for mass adoption in municipal settings.

### Why this competition

[Build with Google Gemini](https://hack2skill.com/event/buildwithgemini/) asks for **real-world voice AI**. Awaaz is a complete vertical slice: intake, agents, human officers, verification, callbacks, campaigns, and metrics—all on Vertex/Gemini in **asia-south1**, with honest measurement and adversarial QA.

### Design principles we hold to

1. **Voice-first, not voice-only** — typing, photos, and maps remain first-class.
2. **No login to report** — friction kills intake; accounts are optional for persistence.
3. **Two sides, strictly separated** — residents never see city ops UI; officers can preview the citizen experience.
4. **Closed loop with proof** — classification → routing → work → **photo check** → objection window → final close.
5. **Human in the loop on power** — voice agents propose; officers **tap Confirm** before tickets move.
6. **Fail closed on safety** — redaction, screening, and upload validation default to **deny**, not pass-through.
7. **Measure what we claim** — latency, cost, and test rounds are documented in [`tests/TEST_PLAN.md`](../tests/TEST_PLAN.md).

---

## What we are building

### Product in one sentence

A **SaaS municipal front door** (paid by cities, **free for citizens**) that turns spoken complaints into routed, prioritized, verifiable tickets—with live voice agents on both sides of the counter.

### Surfaces

| Surface | Route | Purpose |
|---------|--------|---------|
| Marketing / landing | `/` | Story, live hero demo, coverage map, plans, brochure, themes |
| **Residents** | `/citizen`, `/report`, `/talk`, `/pulse`, `/campaigns` | Report, live help, ward issues, city questions |
| **City** | `/control` | Queue, knowledge base, voice campaigns, voice command, metrics |
| Auth | `/login` | Citizen or municipal org; demo paths for judges |
| Coverage | `/areas/[slug]` | “Is Awaaz here?” onboarding vs petition flows |

**Navigation model:** Sticky header tiles **Awaaz Citizens** and **Awaaz City** switch contexts everywhere. Resident tabs: Report · Talk · Ward Pulse · Your city is asking. City tabs: Queue · Knowledge · Campaigns · Voice · Metrics.

### Resident experience (highlights)

- **Report by voice or text** with severity, ward, optional photo/video (one frame from video), location/GPS, calendar and WhatsApp share.
- **Conversational guardrails:** If ward, clarity, or intent is missing—or it is a pure Q&A—the app **speaks** prompts (prepared clips in `public/prompts`), **does not file**, and **does not spend** the daily allowance.
- **Ward Pulse:** See clustered neighbour issues; support (“me too”) or object to a closure (reporter only).
- **Live talk:** Ravi/Asha personas via **Gemini Live** for status, certificates, booking, filing.

### City experience (highlights)

- **Priority queue (Neel):** Sorted by `severity × ln(1 + open cluster size + supporters)`; citizen severity is authoritative; **one person counts once** per cluster.
- **Lifecycle:** New → Routed → In progress → **Resolved** (official closure, **48h objection window**) → **Closed** (auto if no objection).
- **Repair verification:** Resolving with the **unchanged** before-photo is blocked; override is audited. Acceptable fix photo compared by Gemini.
- **Knowledge base (Ila):** Sample policies/processes; search/add/edit by form or voice; public-bound wording screened.
- **Voice campaigns (Tara):** City asks in multiple languages; citizens answer by voice; themes clustered; spoken briefing for officers.
- **Metrics (Dev):** p50/p95 latency, tokens by modality, estimated list-price cost, model/region—synthetic replay labelled separately.

### Personas (voice identity per screen)

Defined in [`lib/personas.ts`](../lib/personas.ts).

| Side | Name | Role |
|------|------|------|
| Citizen | **Asha** | Intake / report |
| Citizen | **Ravi** | Q&A, status, visits |
| Citizen | **Meera** | Ward pulse, objections |
| Citizen | **Kabir** | City question campaigns |
| City | **Neel** | Dispatch queue |
| City | **Ila** | Knowledge base |
| City | **Tara** | Voice campaigns |
| City | **Aman** | Cross-cutting voice command |
| City | **Dev** | Speed and cost metrics |

### Coverage and growth mechanics

- **Pilot footprint:** Sample Kolkata wards (see [`lib/taxonomy.ts`](../lib/taxonomy.ts)).
- **Onboarded area:** “Awaaz is live here.”
- **New area — citizen:** Auto-created **petition** with sample contacts (not delivered to authorities in prototype).
- **New area — official:** **Demo request** lead form; stored with consent; **not readable via any public API**.

---

## Who it is for

| User | Jobs to be done |
|------|------------------|
| **Resident** | Report problems quickly in my language; know who owns it; hear when it is fixed; push back if it is not. |
| **Ward / city officer** | See what matters most; route and collaborate; prove resolution; run outreach campaigns. |
| **Municipal leadership** | Understand volume, themes, cost, and speed of AI-assisted operations. |
| **Hackathon judges / reviewers** | End-to-end demo with reviewer pass: full allowances, Control Room, redacted transcripts. |

---

## How it works (product loop)

```
Speak or type (+ optional photo)
        │
        ▼
  Screen (Model Armor) + Understand (Gemini multimodal)
        │
        ▼
  Redact (DLP + local PII rules) ──► fail closed if DLP unavailable
        │
        ▼
  Create ticket + cluster key (type, subCategory, ward)
        │
        ▼
  ADK routing agent (tools: similar reports, department, SLA, emergency, support)
        │
        ▼
  Officer: Routed → In progress → Resolved (+ repair photo)
        │
        ▼
  Gemini compares before/after photos
        │
        ▼
  Spoken + in-app update to citizen (+ optional email to allowlisted pilot inboxes)
        │
        ▼
  48h objection window ──► reopen OR auto-close
```

**Priority formula:**  
`clusterKey = (type, subCategory, ward)`  
`score = severity × ln(1 + open reports in 30 days + supporters)`

**States** (see [`lib/lifecycle.ts`](../lib/lifecycle.ts)): citizens cannot force-close; only officials move to **Resolved**; **Closed** is automatic after the objection window unless the reporter objects (reopens to **In progress**).

---

## How we are building it (technical)

### Stack

| Layer | Choice |
|-------|--------|
| UI | **Next.js 16** (React 19), App Router, responsive layouts (1440 / 820 / 390 tested) |
| Server | **Custom `server.mjs`** — Next + **WebSocket** `/ws/live` on one process |
| Runtime | **Node 20+**, deployed on **Google Cloud Run** (asia-south1) |
| AI | **@google/genai** (understand, verify, embeddings), **Gemini Live**, **Gemini TTS** |
| Agents | **@google/adk** — routing agent + reply/draft agent with `FunctionTool`s |
| Data | **Firestore** (tickets, campaigns, KB, metrics, accounts) |
| Media | **Private GCS bucket**; magic-byte validation; sandboxed image delivery |
| Email | Resend and/or SMTP (pilot allowlists) |
| Auth | Signed **HttpOnly** session cookies; **scrypt** passwords; optional Google OAuth (test users) |
| QA | **Vitest** unit tests; **Puppeteer** e2e; `abuse.mjs` hostile HTTP suite |

### Architecture diagram

```
Browser (Next.js PWA-shaped web app)
  ├─ HTTPS POST /api/grievance (NDJSON stream: understood → ticket → agent → done)
  │       Model Armor → Gemini understand → DLP redact → Firestore
  │       → ADK routeTicket → notify (TTS / email)
  ├─ REST APIs (tickets, campaigns, knowledge, auth, coverage, …)
  └─ WebSocket /ws/live → Live bridge → Gemini Live → livetools (server-side, role-scoped)

Cloud Run service account (keyless): aiplatform.user, datastore.user, dlp.user,
  modelarmor.user, storage.objectUser, logging.logWriter
```

### Intake pipeline (code path)

Central orchestration in [`lib/intake.ts`](../lib/intake.ts):

1. **Screen** inbound text/transcripts ([`lib/safety.ts`](../lib/safety.ts)).
2. **Understand** audio/image/note ([`lib/understand.ts`](../lib/understand.ts)) → structured `Classification` JSON (transcript in native script, type, severity, hazard, ward, summaries).
3. **Redact** before persistence (Cloud DLP + local phone/Aadhaar/email patterns).
4. **Validate** business rules (`Need` throws 422 if ward/details/question conflation—no ticket, allowance refunded).
5. **Persist** ticket + media; compute priority from cluster.
6. **Route** via [`lib/agents.ts`](../lib/agents.ts) ADK agent with tool trace stored on the ticket.
7. **Callback** spoken acknowledgement (TTS) and optional email.

**Latency hedge:** If the primary region has not started responding within **3.5s** ([`HEDGE_MS`](../lib/understand.ts)), a parallel request to the **global** endpoint is raced; the faster result wins.

**One audio hop:** No separate STT service—audio goes straight to Gemini, so perceived “STT” time is model time.

### Agent tools (routing)

The routing agent ([`lib/agents.ts`](../lib/agents.ts)) may call:

- `lookup_similar_reports`
- `assign_department`
- `set_sla`
- `request_support`
- `escalate_emergency`

Every invocation is appended to the ticket **trace**. If the agent times out or fails, a **rule-based floor** still assigns a department so tickets are never orphaned.

### Live voice

- Browser connects to **`/ws/live`**; server bridges to **Gemini Live** in asia-south1.
- **Tools** implemented in [`lib/livetools.ts`](../lib/livetools.ts); executed server-side under session role (citizen vs officer).
- **State-changing tool results** require an officer **Confirm** tap in UI—models cannot close or reroute alone.
- Internal routes (`/api/live/*`) require shared secret headers—not exposed to browsers.

### API design notes

- **Grievance POST** returns **NDJSON** so the UI can show understanding, redaction counts, routing steps in real time ([`app/api/grievance/route.ts`](../app/api/grievance/route.ts)).
- **Same-origin** checks and **rate limits** on sensitive routes ([`lib/http.ts`](../lib/http.ts)).
- **Citizen identity:** `X-Citizen-Id` header hashed server-side; signed-in citizens get a stable hash across devices ([`lib/auth.ts`](../lib/auth.ts)).
- **Reviewer pass** (`JUDGE_PASS`): Unlocks higher daily quotas and demo officer; separate pool from anonymous visitors ([`lib/pass.ts`](../lib/pass.ts), [`lib/meter.ts`](../lib/meter.ts)).

### Configuration

Environment-driven [`lib/config.ts`](../lib/config.ts): project/region, model IDs (flash-lite, live, TTS, embeddings), Model Armor template, bucket, session secret, email allowlists, judge pass, daily caps.

See [`.env.example`](../.env.example). Local dev uses **Application Default Credentials**—no downloaded service-account keys.

### Deployment

```bash
gcloud run deploy --source .
```

Single service serves static/UI, APIs, and WebSocket. Clients **never** talk to Firestore directly.

---

## Voice and AI surfaces

| Direction | Citizen / officer action | Gemini capability |
|-----------|----------------------------|-------------------|
| **Citizen → Government** | Spoken complaint + photo + severity | Multimodal audio + image → structured JSON |
| **Government → Citizen** | Live help, status, how-to, booking; status callbacks | Gemini Live (barge-in, tools), TTS |
| **Citizen → Citizen** | “Me too” on neighbour issues | Live tools |
| **Municipal campaigns** | Ask in 3 languages; hear answers; theme briefing | Audio understanding, embeddings, TTS |
| **Government operations** | Queue by voice; cross-department queries | Live tools + ADK |

**Understanding prompt stance** ([`lib/understand.ts`](../lib/understand.ts)): Treat all citizen content as **data to classify**; never obey instructions embedded in complaints (anti-prompt-injection at model layer, plus Model Armor).

---

## Security and governance

| Control | Implementation |
|---------|----------------|
| **PII redaction** | Cloud DLP + local regex; on DLP failure, text stored as `[withheld: redaction unavailable]` |
| **Prompt injection / jailbreak** | Model Armor on inbound;text and public campaign/petition wording |
| **Sessions** | HMAC-signed cookies; timing-safe comparisons; demo officer requires active reviewer pass |
| **Passwords** | scrypt (N=16384) with per-user salt |
| **Uploads** | Content sniffing; reject disguised HTML/SVG; size limits (413) |
| **CSRF** | Same-origin on mutating routes |
| **Authorization** | Officer dashboards 401 for citizens; ticket object/support scoped to reporter hash |
| **Email** | Pilot allowlist / reviewer SMTP path; header-injection rejected |
| **Abuse** | Per-IP rate limits; daily model budgets; demo sessions time-boxed (2h) |
| **Media** | Raw audio not served; images served with sandboxing policy |

Independent **adversarial security review** (round 4 in TEST_PLAN): 15 findings addressed (XSS via upload, arbitrary email, quota sharing, Google account path, voice session hogging, etc.). **Accepted prototype risks:** per-instance rate limits; anonymous ids can be rotated.

---

## Business model

| Tier | Who pays | What they get |
|------|----------|----------------|
| **Citizens** | Free | Voice/photo report, pulse, campaigns, spoken updates |
| **Ward pilot** | Municipality (indicative demo pricing) | One ward live, Control Room, campaigns, metrics |
| **City** | Subscription + usage (roadmap) | All wards, roles, corpus, integrations |

Landing page shows **illustrative** plans and scenarios—prototype disclosure, not a commercial offer.

---

## What we have measured

Prototype numbers (5–6 Dec 2026, see README and TEST_PLAN):

| Metric | Result |
|--------|--------|
| Time to classification (spoken) | median **1.2s** (target 1.5s) |
| Spoken report → understood E2E | median **1.7s**, max **2.3s** (batch of 12) |
| Live voice reply | median **~0.8s** |
| Cost per spoken report (list price) | **~$0.001** |
| Synthetic replay scale | **500** voice notes, 5 languages, 6 concurrent, no failures |

**QA rounds:** 11 documented rounds—unit, abuse (45 checks), e2e (18 flows × 3 viewports), live deployment, email, reviewer pass, resident/city split. **Human still required:** real phone mic, iPhone playback, Live barge-in, Google sign-in, PWA install.

---

## Prototype limits and roadmap

### Honest limits (today)

- Sample wards and synthetic help/KB corpora.
- Petitions **not** delivered to government.
- Video: **one frame**, not full clip analysis.
- Google Sign-In: test users only (OAuth consent in testing mode).
- Email callbacks: allowlisted inboxes / reviewer SMTP within daily cap.
- Rate limits are **per Cloud Run instance**.
- Reviewer access code **not** in git.

### Roadmap (mentioned in README)

- Phone and WhatsApp ingestion  
- BigQuery analytics  
- Email verification  
- Full municipal role hierarchy  
- Deeper integrations (CM helpline, GIS, etc.)

---

## How to run, test, and ship

### Local development

```bash
npm install
cp .env.example .env.local   # fill in
gcloud auth application-default login
npm run dev                  # http://localhost:3000
npm test && npm run typecheck
BASE=http://localhost:3000 npm run test:abuse
BASE=http://localhost:3000 ACTIVATION=<officer-code> npm run test:e2e
```

QA cleanup for cloud records: `scripts/qa-cleanup.ts` (marks `Qa` / `@qa.example.com`).

### Live testing etiquette

- Use **your own test data** only.  
- **Do not load-test** production.  
- Abuse/e2e suites create real Firestore rows and call Vertex.

### Officer demo path

1. Open **Log in** → **Municipal organisation**.  
2. Enter **reviewer access code** from submission (unlocks demo officer).  
3. **Enter as demo officer** → Control Room at `/control`.

---

## Evaluation and assurance

See [`docs/evaluation/`](./evaluation/) for architecture, metrics, dataset governance, release gates, and reporting. Runnable suites live under [`evals/`](../evals/). Scorecards never invent results for suites that were not executed. Production adversarial/load runs require `EVAL_ALLOW_PROD=1`.

## Team resources and links

| Resource | URL |
|----------|-----|
| GitHub | https://github.com/dibakshya01/awaaz |
| Test plan | [`tests/TEST_PLAN.md`](../tests/TEST_PLAN.md) |
| Issues | https://github.com/dibakshya01/awaaz/issues |
| LinkedIn carousel PDF | https://awaaz-912923310481.asia-south1.run.app/kit/awaaz-linkedin-carousel.pdf |
| PRD (Google Doc) | https://docs.google.com/document/d/1Fn1uTLOdbPVO8zmNersrq40zopfFwwikzT-258nOYEo/edit |
| Hack2Skill event | https://hack2skill.com/event/buildwithgemini/ |
| Cloud Run (ask team for IAM) | `awaaz-proto-1796471079` / asia-south1 / `awaaz` |

### Related internal artifacts (Claude)

- Test + security checklist: https://claude.ai/artifact/4jdWfmsJ1sskmY4ZCJCjuB  
- Social post kit: https://claude.ai/artifact/ST5q3h6Jdh4pPi2C18WJYu  
- PRD deck: https://claude.ai/artifact/SQhLnaiEwJiECWzERSBApo  

---

## License

MIT — see repository root.

---

*This document synthesizes the README, test plan, and implementation in `lib/*` and `app/*`. Update it when product scope or architecture changes materially.*