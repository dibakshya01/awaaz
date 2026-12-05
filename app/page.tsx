"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Coverage from "@/components/marketing/Coverage";
import HeroDemo from "@/components/marketing/HeroDemo";
import { Count, Reveal, ScrollCue, Voices } from "@/components/marketing/Motion";
import { ArrowIcon, MicIcon } from "@/components/Icons";
import { useLang } from "@/components/Shell";
import { ms } from "@/lib/client";
import { t } from "@/lib/i18n";

const LOOP = [["Speak", "In your own language, with a photo."], ["Understand", "Gemini hears words, urgency and emotion."], ["Route", "An agent picks the department and deadline."], ["Fix", "Officers work the highest priority first."], ["Prove", "Gemini checks the after-photo."], ["Tell", "The citizen hears the outcome and has 48 hours to object."]];
const CHANNELS = [
  ["Citizen → Government", "Speak a complaint with a photo. It becomes a routed ticket.", "/report", "Report by voice"],
  ["Government → Citizen", "A live voice agent for tickets, certificates and appointments.", "/talk", "Talk to Awaaz"],
  ["Citizen → Citizen", "See what neighbours raised and add your voice.", "/pulse", "Ward Pulse"],
  ["Voice campaigns", "The city asks aloud. People answer aloud. Themes appear.", "/campaigns", "Answer a question"],
  ["Municipal operations", "Run the queue by voice, with agents across departments.", "/login?as=officer", "Control Room"],
];
const PLANS = [
  { name: "Citizens", price: "Free", note: "Always", points: ["Report by voice or photo", "No app store, no login needed", "Spoken updates in your language", "Petition for your area"], cta: ["Report a problem", "/report"] },
  { name: "Ward pilot", price: "Free demo", note: "Indicative", points: ["One ward, live in days", "Control Room with priority matrix", "Voice campaigns", "Per-call latency and cost view"], cta: ["Book a demo", "#coverage"], hot: true },
  { name: "City", price: "Talk to us", note: "Subscription plus usage", points: ["All wards and departments", "Role-based access", "Your service help corpus", "Integration planning (roadmap)"], cta: ["Book a demo", "#coverage"] },
];

export default function Home() {
  const { lang } = useLang();
  const [s, set] = useState<{ voices: number; sample: number; liveReplyMs: number | null; costPerReportUsd: number | null } | null>(null);
  useEffect(() => { fetch("/api/stats").then((r) => (r.ok ? r.json() : null)).then(set).catch(() => {}); }, []);
  const [reviewer, setReviewer] = useState(false);
  useEffect(() => { fetch("/api/auth").then((r) => r.json()).then((a) => setReviewer(!!a.pass)).catch(() => {}); }, []);
  return (<div className="landing">
    <Reveal />
    {reviewer && <div className="card reviewer" role="status"><b>Reviewer access is on.</b><span>Try both sides:</span><Link className="btn primary" href="/citizen">Try the resident side</Link><Link className="btn" href="/login?as=officer">Open the demo Control Room</Link></div>}
    <section className="hero2">
      <div className="hero-copy">
        <p className="eyebrow">Voice-first grievance resolution for cities and the people in them</p>
        <h1>{t("heroTitle", lang)}</h1>
        <p className="lede">{t("heroSub", lang)}</p>
        <div className="row"><Link className="btn primary lg pulsebtn" href="/citizen"><MicIcon />{t("report", lang)}, no login</Link><Link className="btn lg" href="/login">Log in</Link></div>
        <p className="muted small">English · हिन्दी · বাংলা · also understands Tamil and Marathi</p>
      </div>
      <HeroDemo />
      <ScrollCue />
    </section>
    <span id="more" className="anchor" />
    <Voices />

    {s && <div className="proof">
      <div><b><Count to={s.voices} /></b><span>voices in the pilot ({s.sample} are synthetic sample data)</span></div>
      <div><b>{ms(s.liveReplyMs)}</b><span>median live voice reply, measured</span></div>
      <div><b>{s.costPerReportUsd == null ? "–" : `$${s.costPerReportUsd.toFixed(4)}`}</b><span>average model cost to understand a report</span></div>
      <div><b>5</b><span>spoken languages replayed</span></div>
    </div>}

    <section className="audiences">
      <Link href="/citizen" className="card aud citizen"><p className="eyebrow">For citizens</p><h2>Be heard in one minute.</h2><p>Say what is wrong. See who owns it. Hear when it is fixed, and say so if it is not.</p><b>Continue as a citizen</b></Link>
      <Link href="/login?as=officer" className="card aud officer"><p className="eyebrow">For municipal bodies</p><h2>Hear the whole city.</h2><p>Priority by severity and frequency, agent routing, voice campaigns, and cost you can see per call.</p><b>Open the Control Room</b></Link>
    </section>

    <section><p className="eyebrow">The closed loop</p><h2>From a spoken sentence to a verified fix</h2>
      <ol className="timeline">{LOOP.map(([k, d], i) => <li key={k} style={{ ["--i" as string]: i }}><b>{k}</b><span>{d}</span></li>)}</ol>
    </section>

    <section><p className="eyebrow">Voice in every direction</p><h2>One engine, five conversations</h2>
      <div className="grid">{CHANNELS.map(([k, d, h, c]) => <Link key={k} href={h} className="card tile"><small>{k}</small><p>{d}</p><b>{c}</b></Link>)}</div>
    </section>

    <Coverage />

    <section id="pricing"><p className="eyebrow">Plans</p><h2>Software as a service for municipalities. Free for citizens.</h2>
      <div className="plans">{PLANS.map((p) => <div key={p.name} className={`card plan ${p.hot ? "hot" : ""}`}><h3>{p.name}</h3><p className="price">{p.price}</p><p className="muted small">{p.note}</p><ul>{p.points.map((x) => <li key={x}>{x}</li>)}</ul><Link className={`btn ${p.hot ? "primary" : ""} wide`} href={p.cta[1]}>{p.cta[0]}</Link></div>)}</div>
      <p className="muted small center-text">Prototype pricing, shown to illustrate the model. <Link href="/brochure">Read the brochure</Link>.</p>
    </section>

    <section className="closing"><h2>Your city is already talking.</h2><p>Give it a line that listens.</p><div className="row center"><Link className="btn primary lg" href="/citizen">Try it now</Link><a className="btn lg" href="#coverage">Bring Awaaz to my area<ArrowIcon /></a></div></section>
  </div>);
}
