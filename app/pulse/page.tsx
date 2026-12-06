"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AgentCard from "@/components/AgentCard";
import { Citizen } from "@/components/Avatar";
import { useLang } from "@/components/Shell";
import { ago, api, playFrom } from "@/lib/client";
import { t } from "@/lib/i18n";
import { STATE_LABEL } from "@/lib/lifecycle";
import { label, WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const FLOW = ["New", "Routed", "InProgress", "Resolved", "Closed"] as const;
export default function Pulse() {
  const { lang } = useLang();
  const [ward, setWard] = useState(""), [d, setD] = useState<any>(null), [err, setErr] = useState("");
  const load = useCallback(() => api<any>(`/api/dashboard/citizen${ward ? `?ward=${encodeURIComponent(ward)}` : ""}`).then((x) => { setD(x); }).catch((e) => setErr(e.message)), [ward]);
  useEffect(() => { load(); const i = setInterval(() => document.visibilityState === "visible" && load(), 8000); return () => clearInterval(i); }, [load]);
  const act = (path: string, body?: object) => { setErr(""); api(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) }).then(load).catch((e) => setErr(e.message)); };
  return (<div className="narrow">
    <div className="between"><h2>{t("pulse", lang)}</h2><select value={ward} onChange={(e) => setWard(e.target.value)}><option value="">All wards</option>{WARDS.map((w) => <option key={w}>{w}</option>)}</select></div>
    {err && <p className="err">{err}</p>}
    <AgentCard who="pulse">Ask what your ward is saying, or tap “Me too” below: every one counts another person and lifts the issue.</AgentCard>
    {!d ? <p className="muted">Loading…</p> : <>
      <div className="stats"><div className="card"><b>{d.totals.open}</b><span>open</span></div><div className="card"><b>{d.totals.resolved}</b><span>closed</span></div><div className="card"><b>{d.totals.total}</b><span>voices heard</span></div></div>
      <h3>{t("mine", lang)}</h3>
      {!d.mine.length && <div className="card empty"><p>You have not reported anything from this device yet.</p><Link className="btn primary" href="/report">{t("report", lang)} →</Link></div>}
      {d.mine.map((m: any) => <div key={m.id} className="card result">
        <div className="between"><span className="reporter"><Citizen id={m.id} /><b>{m.id} · {label(m.subCategory)}</b></span><span className={`state ${m.status}`}>{STATE_LABEL[m.status as keyof typeof STATE_LABEL]}</span></div>
        <p>{m.citizenSummary}</p>
        <div className="progress">{FLOW.map((f, i) => <i key={f} className={i <= FLOW.indexOf(m.status) ? "on" : ""} title={f} />)}</div>
        <p className="muted small">{m.department} · {m.ward} · {ago(m.createdAt)}{m.supporterCount ? ` · ${m.supporterCount} neighbour(s) agree` : ""}</p>
        {m.updates.map((u: any, i: number) => <div key={i} className="update"><p>{u.message}</p><div className="row"><button className="chip" onClick={() => playFrom(`/api/ticket/${m.id}/speech?i=${i}`).catch((e) => setErr(e.message))}>▶ {t("listen", lang)}</button><span className="muted small">{u.channel === "email" ? `email ${u.delivery}` : "on screen"} · {ago(u.at)}</span></div></div>)}
        {m.status === "Resolved" && <div className="confirm"><b>{t("closedQ", lang)}</b>{m.verification ? <span className="muted small">Gemini photo check: {m.verification.replace("_", " ")}</span> : <span className="muted small">Closed without a photo as proof</span>}
          <span className="muted small">{Math.max(1, Math.ceil((Date.parse(m.objectUntil) - Date.now()) / 3600_000))} {t("hoursLeft", lang)}</span>
          <form className="row" onSubmit={(e) => { e.preventDefault(); act(`/api/ticket/${m.id}/object`, { reason: new FormData(e.currentTarget).get("reason") }); }}><input name="reason" maxLength={300} placeholder={t("whyNot", lang)} aria-label={t("whyNot", lang)} /><button className="btn">{t("object", lang)}</button></form></div>}
      </div>)}
      <h3>{t("top", lang)}</h3>
      {d.top.map((x: any, i: number) => <div key={x.id} className="card issue pissue"><span className="rankno">{i + 1}</span><Citizen id={x.id} size={40} />
        <div className="grow"><b>{label(x.subCategory)} · {x.ward}</b><p>{x.summary}</p><p className="muted small">severity {x.severity} · {x.frequency} voice(s) · score {x.priorityScore} · {STATE_LABEL[x.status as keyof typeof STATE_LABEL]}{(x.seed || x.synthetic) && " · sample data"}</p></div>
        {!x.mine && <button className="chip" disabled={x.supported} onClick={() => act(`/api/ticket/${x.id}/support`)}>{x.supported ? "✓" : "+"} {t("meToo", lang)}</button>}
      </div>)}
      {!d.top.length && <p className="muted">No open issues here.</p>}
    </>}
  </div>);
}
