# Awaaz — say it, and it gets fixed

Voice-first municipal grievance resolution on Google Gemini. A citizen speaks (English, Hindi, Bengali or a mix), Gemini understands, agents route, officers fix, Gemini checks the proof, and the citizen is told, by voice, in their own language. No app, no login.

Team **Zero Trust on the rocks** · Build with Google Gemini · Open Innovation: Real-World Voice AI.

**Demo video:** https://youtu.be/Hl_qf4NBPG4

**Live:** https://awaaz-912923310481.asia-south1.run.app · Reviewers: use the access link in the submission to open the demo Control Room.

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

## Measured on the prototype (5 Dec 2026)

| | |
|---|---|
| Time to classification, spoken report | median 1.2 s over 24 test reports (target 1.5 s) |
| End to end, spoken report to understood | median 1.7 s, slowest 2.3 s in a separate batch of 12 |
| Live voice reply | median about 0.8 s across test turns |
| Model cost to understand one spoken report | about $0.001 at list price |
| Scale replay | 500 synthetic voice notes in five languages, no failures, 6 concurrent |

Small samples on a prototype. Cold or throttled calls have taken 5 to 15 s, which is why a slow call is hedged with a backup request. The browser microphone path is verified with a simulated microphone; real phones are still being tested.

## Governance

Sensitive Data Protection redacts text before it is stored (fails closed). Model Armor screens typed text and transcripts for prompt injection, and public wording (petitions, campaigns) for harmful content. Sessions are signed HttpOnly cookies checked on the server; passwords are salted scrypt hashes. Voice-agent tools run server-side under the caller's role, and state changes need a human tap. Uploads are typed by their bytes; photos are served with a sandboxing policy; raw audio is never served. Public endpoints are rate limited and model use has daily budgets. Email callbacks go only to approved inboxes in the pilot. Demo officers cannot close other people's campaigns, and their sessions last two hours.

## Honest limits

Google sign-in works for listed test users (the consent screen is in testing mode). Email callbacks go through Resend to approved inboxes, or through a configured mailbox (`SMTP_USER`, `SMTP_PASSWORD`), which also reaches reviewers at the address they enter, within a daily cap. Everyone else sees and hears updates in the app. Prototype: sample wards, sample help corpus and knowledge documents, one frame (not the whole clip) from a video, Google Maps as an embedded view, sample petition contacts and illustrative pricing and scenarios. Replayed records are labelled synthetic. Anyone holding the reviewer pass can see redacted transcripts and report photos in the demo Control Room and move tickets forward. Rate limits are per instance. Petitions are not delivered to any authority. Phone and WhatsApp ingestion, BigQuery analytics, email verification and a full role hierarchy are roadmap.

## Open demo and reviewer access

Anyone can browse, and try a few reports and calls each day from a small shared allowance. Reviewers get an access link (or code) with the submission: it unlocks the full limits, a separate daily pool that visitors cannot drain, and the demo Control Room. The code is not in this repository.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in
gcloud auth application-default login
npm run dev                  # http://localhost:3000
npm test && npm run typecheck
BASE=http://localhost:3000 npm run test:abuse
BASE=http://localhost:3000 npm run test:e2e
```

See [tests/TEST_PLAN.md](tests/TEST_PLAN.md) for the cases and results.

## Evaluation and assurance (Workstream 13)

Architecture and gates: [docs/evaluation/](docs/evaluation/). Product narrative: [docs/WHAT_WE_ARE_BUILDING.md](docs/WHAT_WE_ARE_BUILDING.md).

```bash
npm run eval:unit          # Gate 1 — typecheck/unit/lifecycle
npm run eval:workflow      # state machine + optional e2e
npm run eval:knowledge     # lexical KB retrieval metrics
npm run eval:agents        # unauthorized action rate gate
npm run eval:scorecard     # merge reports (never fabricates missing runs)
npm run eval:all           # safe local suites
# Needs a running server; refuses production unless EVAL_ALLOW_PROD=1:
EVAL_BASE=http://127.0.0.1:3000 npm run eval:security
```

Judge-facing demos: `/eval` (reviewer pass or officer). Reports distinguish recorded runs from fixtures.

Runtime service account roles: `aiplatform.user`, `datastore.user`, `logging.logWriter`, `dlp.user`, `modelarmor.user`, and `storage.objectUser` on the media bucket. Deploy with `gcloud run deploy --source .`.

MIT licensed.
