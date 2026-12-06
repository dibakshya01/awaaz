# Awaaz — say it, and it gets fixed

Voice-first municipal grievance resolution on Google Gemini. A citizen speaks (English, Hindi, Bengali or a mix), Gemini understands, agents route, officers fix, Gemini checks the proof, and the citizen is told, by voice, in their own language. No app, no login.

Team **Zero Trust on the rocks** · Build with Google Gemini · Open Innovation: Real-World Voice AI.

**Demo video:** https://youtu.be/Hl_qf4NBPG4

**Live:** https://awaaz-912923310481.asia-south1.run.app · No access code is needed: on the City side, choose Enter as demo officer.

## What it is

A software-as-a-service front door for municipal bodies, free for citizens, that installs to a phone's home screen.

- **Landing page** with a live illustration, measured headline numbers, plans, brochure, light and dark themes.
- **Log in as a citizen or a municipal organisation** (email and password, or Google for listed test users). Reporting never needs a login.
- **Is Awaaz in your area?** An animated dotted world map. New areas get a free-demo request form (officials) or an automatically created petition with sample contacts (citizens).
- **The loop:** voice or photo report → Gemini understanding → agent routing → officer action → photo check → the official marks it closed → spoken update → the citizen has 48 hours to object → otherwise it closes automatically.

## Two sides, kept apart

| Resident side | City side |
|---|---|
| ![Four resident choices](docs/resident-tiles.jpg) | ![Control Room queue](docs/city-queue-neel.jpg) |
| ![The report screen asks for a missing ward](docs/asha-asks-ward.jpg) | ![Knowledge base](docs/knowledge-base-ila.jpg) |

**Residents** (`/citizen`) get four large choices that become tabs: report, talk, ward pulse and the city's questions. **The city** (`/control`) gets its own tabs: queue, knowledge base, voice campaigns, voice command and metrics. Residents never see the city's navigation; an officer can switch to the resident view and back. Two tiles in the sticky header, **Awaaz Citizens** and **Awaaz City**, switch sides on every screen, with the current one highlighted. The landing page peeks downward once to show there is more.

**Reporting that talks back.** The microphone opens a listening sheet that stops when you pause, and Send sits beside it. If the ward is missing, the problem is unclear or it is really a question, the app says so aloud (prepared clips in `public/prompts`) and asks for what it needs; nothing is filed and the open allowance is not spent. Add a photo, or a short video from which one frame is sent. Use your location (or a photo's GPS) to suggest the ward and see it on Google Maps; add the deadline to Google Calendar; share on WhatsApp.

**A voice on every screen**, each with a name, a focus and a drawn avatar (`lib/personas.ts`):

| Residents | | City | |
|---|---|---|---|
| Asha | takes down your problem | Neel | dispatch desk |
| Ravi | answers questions, books visits | Ila | policies and processes |
| Meera | your ward and your reports | Tara | city questions and themes |
| Kabir | records your view | Aman, Dev | commands; speed and cost |

**City knowledge base.** Invented sample policies, processes and circulars that officers can search, add to and amend by hand or by voice (a person taps Confirm). New wording passes content screening.

## Voice in every direction

| Channel | What you can do | Gemini surface |
|---|---|---|
| Citizen → Government | Speak a complaint with a photo and severity | one-hop multimodal audio + image → structured JSON |
| Government → Citizen | Live conversation: report, status, how-to-get-a-certificate, book a visit; spoken status callbacks | Gemini Live (barge-in, tool calls), Gemini TTS |
| Citizen → Citizen | “Me too” on a neighbour's issue, by tap or voice | Live tools |
| Municipal voice campaigns | Ask aloud in 3 languages, hear answers, cluster themes, hear the briefing | audio understanding, embeddings, TTS |
| Government operations | Run the queue by voice (a person taps Confirm before anything changes); cross-department support | Live tools, Agent Development Kit |

## Architecture

```
Browser (Next.js)
  ├─ HTTPS: voice + photo ──► Cloud Run (one service, keyless runtime SA)
  │                            Model Armor ► Gemini (asia-south1) ► Sensitive Data Protection
  │                            ► Firestore ► ADK routing agent ► ADK reply agent ► callback
  └─ WebSocket /ws/live ────► Live bridge ◄─► Gemini Live (asia-south1) ─► server-side tools
Firestore: tickets, grievances, campaigns, knowledge, metrics, notifications · private Cloud Storage: media
```

- **Tail latency:** if the Mumbai endpoint has not started answering a report within 3.5 s, a backup request goes to the global endpoint and the faster one wins.
- **One audio hop.** There is no separate speech-to-text service; Gemini hears the audio directly, so STT latency is part of the model latency.
- **One service** serves the UI, the API and the voice WebSocket. Clients never touch Firestore.
- **Priority:** `clusterKey = (type, subCategory, ward)`, `score = severity × ln(1 + open reports in 30 days + supporters)`. The citizen's severity is authoritative.
- **Closed loop:** New → Routed → In progress → Closed by official (`Resolved`) → Closed. When the official attaches a repair photo, Gemini compares it with the original. The resident cannot close a ticket and does not need to: they have 48 hours to object, which reopens it; with no objection it closes automatically.
- **Priority counts people:** one person filing twice, or filing and supporting, counts once.
- **Agents (ADK):** the routing agent calls `lookup_similar_reports`, `assign_department`, `set_sla`, `request_support`, `escalate_emergency`; every call is stored on the ticket. A rule-based floor keeps tickets owned if the agent fails.
- **Metrics:** generation and live-voice calls record latency, time to classification, tokens by modality, cost at list price, model and region (embedding calls are not metered). p50/p95 and per-call detail are on the Control Room, with synthetic replay traffic reported separately.

## Measured on the prototype

**Final build, 6 Dec 2026, live service:** 30 spoken reports (Gemini speech clips in English, Hindi and Bengali, 7 to 8 s each) sent through the public HTTPS endpoint from a laptop in India, one every 8.5 s. 30 completed, 0 failed. Cloud Run, 1 vCPU, 1 to 3 instances.

| | n | result |
|---|---|---|
| Spoken report to "Understood" (what the person waits for) | 30 | median 2.0 s, 95th percentile 6.3 s, slowest 7.1 s |
| Ticket created | 30 | median 2.2 s |
| Routed and acknowledged | 30 | median 4.4 s, 95th percentile 10.1 s, slowest 13.2 s |
| Model's first classification field (server side) | 30 | median 1.1 s, 95th percentile 2.2 s |
| Model cost per filed report, list price | 30 | about $0.0018 ($0.0009 understand, $0.0009 routing agent) |

Earlier samples (5 Dec, earlier builds, small): live voice reply median about 0.8 s over 14 turns; reply agent 0.8 s; repair photo check 1.2 s; spoken callback (TTS) 3.3 s. Not re-measured.

What these numbers are not: all speech is clean synthetic audio, so real phone audio is untested; one network vantage point; at most about two reports in flight at once; costs are model calls at list price and leave out spoken callbacks, safety screening, data redaction, the database, hosting and networking; the price table is typed from the published list read on 5 Dec and not checked against an invoice. The first request after a quiet spell took 7 s, and slow calls are raced against a backup request after 3.5 s. A separate 500-note synthetic replay tested understanding only (six at a time, no failures after retries, $0.48); routing was skipped for 499 of them and accuracy was not scored. The browser microphone path is verified with a simulated microphone; real phones are still being tested.

## Governance

Sensitive Data Protection redacts text before it is stored (fails closed). Model Armor screens typed text and transcripts for prompt injection, and public wording (petitions, campaigns) for harmful content. Sessions are signed HttpOnly cookies checked on the server; passwords are salted scrypt hashes. Voice-agent tools run server-side under the caller's role, and state changes need a human tap. Uploads are typed by their bytes; photos are served with a sandboxing policy; raw audio is never served. Public endpoints are rate limited and model use has daily budgets. Email callbacks go only to approved inboxes in the pilot. Demo officers cannot close other people's campaigns, and their sessions last two hours.

## Honest limits

Google sign-in works for listed test users (the consent screen is in testing mode). Email callbacks go through Resend to approved inboxes, or through a configured mailbox (`SMTP_USER`, `SMTP_PASSWORD`), which also reaches reviewers at the address they enter, within a daily cap. Everyone else sees and hears updates in the app. Prototype: sample wards, sample help corpus and knowledge documents, one frame (not the whole clip) from a video, Google Maps as an embedded view, sample petition contacts and illustrative pricing and scenarios. Replayed records are labelled synthetic. Anyone holding the reviewer pass can see redacted transcripts and report photos in the demo Control Room and move tickets forward. Rate limits are per instance. Petitions are not delivered to any authority. Phone and WhatsApp ingestion, BigQuery analytics, email verification and a full role hierarchy are roadmap.

## Open demo

Nothing needs an access code. Anyone can report, talk to the voice agents and open the demo Control Room with one click (City, then Enter as demo officer). Each visitor gets a daily allowance of model calls (reports 8, live calls 6, campaign answers 8, guide turns 60) inside shared daily ceilings, so a public link cannot drain the credits. The old reviewer link (`/judge/<code>`) still works and draws from a separate, larger pool, but nothing depends on it. `DEMO_OPEN=false` closes the demo officer again.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in
gcloud auth application-default login
npm run dev                  # http://localhost:3000
npm test && npm run typecheck && npm run lint
npm run build && npm start   # production mode, any shell
BASE=http://localhost:3000 npm run test:abuse
BASE=http://localhost:3000 npm run test:e2e
```

See [tests/TEST_PLAN.md](tests/TEST_PLAN.md) for the cases and results.

Runtime service account roles: `aiplatform.user`, `datastore.user`, `logging.logWriter`, `dlp.user`, `modelarmor.user`, and `storage.objectUser` on the media bucket. Deploy with `gcloud run deploy --source .`.

MIT licensed.
