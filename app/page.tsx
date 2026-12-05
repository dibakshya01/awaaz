"use client";
import Link from "next/link";
import { useLang } from "@/components/Shell";
import { t } from "@/lib/i18n";

const channels = [
  ["Citizen → Government", "Speak a complaint with a photo. It becomes a routed ticket in seconds.", "/report", "Report by voice"],
  ["Government → Citizen", "Ask about certificates or your ticket in a live conversation. Updates are read aloud.", "/talk", "Live voice agent"],
  ["Citizen → Citizen", "Hear what your neighbours raised and add your voice with “me too”.", "/pulse", "Ward Pulse"],
  ["Voice campaigns", "The municipality asks aloud. Citizens answer aloud. Themes appear.", "/campaigns", "Answer a question"],
  ["Government operations", "Officers run the queue by voice; agents bring in a second department when needed.", "/control", "Control Room"],
];
export default function Home() {
  const { lang } = useLang();
  return (<>
    <section className="hero">
      <h1>{t("heroTitle", lang)}</h1>
      <p>{t("heroSub", lang)}</p>
      <div className="row center"><Link className="btn primary" href="/report">{t("report", lang)}</Link><Link className="btn" href="/talk">{t("talk", lang)}</Link></div>
    </section>
    <ol className="loop">{["Speak", "Understand", "Ticket", "Route", "Fix", "Prove", "Tell the citizen"].map((s) => <li key={s}>{s}</li>)}</ol>
    <section className="grid">{channels.map(([k, d, h, c]) => <Link key={k} href={h} className="card tile"><small>{k}</small><p>{d}</p><b>{c} →</b></Link>)}</section>
  </>);
}
