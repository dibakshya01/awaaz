"use client";
import { Lockup } from "@/components/Logo";
import Link from "next/link";
import { useEffect, useState } from "react";
import Coverage from "@/components/marketing/Coverage";
import VoiceConsole from "@/components/marketing/VoiceConsole";
import { Count, Reveal, ScrollCue, Voices } from "@/components/marketing/Motion";
import Glyph from "@/components/Glyph";
import { ArrowIcon, MicIcon } from "@/components/Icons";
import Showcase from "@/components/marketing/Showcase";
import { useLang } from "@/components/Shell";
import { ms } from "@/lib/client";
import { t } from "@/lib/i18n";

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
    {reviewer && <div className="card reviewer" role="status"><i aria-hidden="true"><Glyph name="check" /></i><p><b>Reviewer access is on</b><span>Both sides are open to you. Pick one to start.</span></p><div><Link className="btn primary" href="/citizen">Resident side</Link><Link className="btn" href="/login?as=officer">Control Room</Link></div></div>}
    <section className="hero2">
      <div className="hero-copy">
        <Lockup />
        <p className="eyebrow">Voice-first grievance resolution for cities and the people in them</p>
        <h1>{t("heroTitle", lang)}</h1>
        <p className="lede">{t("heroSub", lang)}</p>
        <div className="row"><Link className="btn primary lg pulsebtn" href="/citizen"><MicIcon />{t("report", lang)}, no login</Link><Link className="btn lg" href="/login">Log in</Link></div>
        <ul className="hfeat"><li><i><Glyph name="speech" /></i><p><b>Five languages</b><span>English, हिन्दी, বাংলা, தமிழ், मराठी</span></p></li><li><i><Glyph name="spark" /></i><p><b>One pass</b><span>Understood and routed together</span></p></li><li><i><Glyph name="shield" /></i><p><b>Proof of closure</b><span>Checked against a photo</span></p></li></ul>
      </div>
      <VoiceConsole />
      <ScrollCue />
    </section>
    <span id="more" className="anchor" />
    <Voices />

    {s && <div className="proof">
      <div><b><Count to={s.voices} /></b><span>Voices in the pilot ({s.sample} are synthetic sample data)</span></div>
      <div><b>{ms(s.liveReplyMs)}</b><span>Median live voice reply, measured</span></div>
      <div><b>{s.costPerReportUsd == null ? "–" : `$${s.costPerReportUsd.toFixed(4)}`}</b><span>Average model cost to understand a report</span></div>
      <div><b>5</b><span>Spoken languages replayed</span></div>
    </div>}

    <Showcase replyMs={ms(s?.liveReplyMs ?? null)} cost={s?.costPerReportUsd == null ? "–" : `$${s.costPerReportUsd.toFixed(4)}`} />

    <Coverage />

    <section id="pricing"><p className="eyebrow">Plans</p><h2>Software as a service for municipalities. Free for citizens.</h2>
      <div className="plans">{PLANS.map((p) => <div key={p.name} className={`card plan ${p.hot ? "hot" : ""}`}><h3>{p.name}</h3><p className="price">{p.price}</p><p className="muted small">{p.note}</p><ul>{p.points.map((x) => <li key={x}>{x}</li>)}</ul><Link className={`btn ${p.hot ? "primary" : ""} wide`} href={p.cta[1]}>{p.cta[0]}</Link></div>)}</div>
      <p className="muted small center-text">Prototype pricing, shown to illustrate the model. <Link href="/brochure">Read the brochure</Link>.</p>
    </section>

    <section className="closing"><h2>Your city is already talking.</h2><p>Give it a line that listens.</p><div className="row center"><Link className="btn primary lg" href="/citizen">Try it now</Link><a className="btn lg" href="#coverage">Bring Awaaz to my area<ArrowIcon /></a></div></section>
  </div>);
}
