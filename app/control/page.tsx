"use client";
import { useCallback, useEffect, useState } from "react";
import Campaigns from "@/components/control/Campaigns";
import Metrics from "@/components/control/Metrics";
import Queue from "@/components/control/Queue";
import LiveCall from "@/components/LiveCall";
import { api, ms, usd } from "@/lib/client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Control() {
  const [officer, setOfficer] = useState<boolean | null>(null), [demo, setDemo] = useState(""), [pass, setPass] = useState("");
  const [d, setD] = useState<any>(null), [err, setErr] = useState(""), [tab, setTab] = useState("Queue");
  useEffect(() => { api<any>("/api/officer/session").then((s) => { setOfficer(s.officer); setDemo(s.demoPasscode || ""); }).catch((e) => setErr(e.message)); }, []);
  const load = useCallback(() => api<any>("/api/dashboard/leadership").then((x) => { setD(x); setErr(""); }).catch((e) => { setErr(e.message); if (/officer/i.test(e.message)) setOfficer(false); }), []);
  useEffect(() => { if (!officer) return; load(); const i = setInterval(() => document.visibilityState === "visible" && load(), 6000); return () => clearInterval(i); }, [officer, load]);
  const login = (p: string) => api("/api/officer/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ passcode: p }) }).then(() => { setOfficer(true); setErr(""); }).catch((e) => setErr(e.message));

  if (officer === null) return <div className="narrow"><p className="muted">{err || "Loading…"}</p></div>;
  if (!officer) return (<div className="narrow"><h2>Control Room</h2>
    <form className="card form" onSubmit={(e) => { e.preventDefault(); login(pass); }}>
      <p>Officer access. Roles are enforced on the server.</p>
      <label className="field">Passcode<input type="password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
      <button className="btn primary wide">Sign in</button>
      {demo && <button type="button" className="btn wide" onClick={() => login(demo)}>Enter as demo officer (for judges)</button>}
      {err && <p className="err">{err}</p>}
    </form></div>);

  const u = d?.metrics.steps.find((s: any) => s.step === "understand"), live = d?.metrics.steps.find((s: any) => s.step === "live_turn");
  return (<div className="wide-page">
    <div className="between"><h2>Control Room</h2><button className="chip" onClick={() => api("/api/officer/session", { method: "DELETE" }).then(() => setOfficer(false))}>Sign out</button></div>
    {err && <p className="err">{err}</p>}
    {!d ? <p className="muted">Loading…</p> : <>
      <div className="stats six">
        <div className="card"><b>{d.totals.open}</b><span>open · {d.totals.overdue} overdue</span></div>
        <div className="card"><b>{d.totals.closed}</b><span>closed by citizen · {d.totals.resolved} awaiting</span></div>
        <div className="card"><b>{ms(u?.classifiedP50)}</b><span>classified p50 · e2e p95 {ms(u?.e2eP95)}</span></div>
        <div className="card"><b>{ms(live?.ttftP50)}</b><span>live voice reply p50</span></div>
        <div className="card"><b>{usd(d.metrics.totalCostUsd)}</b><span>{d.metrics.totalCalls} model calls</span></div>
        <div className="card"><b>{u ? usd(u.avgCostUsd) : "–"}</b><span>per voice report</span></div>
      </div>
      {d.alerts.length > 0 && <div className="alerts">{d.alerts.map((a: any) => <span key={a.ticketId} className={a.emergency ? "bad" : ""}>{a.emergency ? "⚠ Emergency" : "▲ Emerging"} · {a.subCategory.replace(/_/g, " ")} · {a.ward} · {a.open} open, {a.fresh} today</span>)}</div>}
      <div className="tabs">{["Queue", "Metrics", "Voice campaigns", "Voice command"].map((x) => <button key={x} className={tab === x ? "on" : ""} onClick={() => setTab(x)}>{x}</button>)}</div>
      {tab === "Queue" && <Queue d={d} reload={load} />}
      {tab === "Metrics" && <Metrics d={d} />}
      {tab === "Voice campaigns" && <Campaigns />}
      {tab === "Voice command" && <div className="narrow"><p className="muted">Run the ward by voice: ask for priorities, move tickets, launch a campaign, hear results.</p><LiveCall role="officer" hints={["What are the top three priorities?", "How much have the AI calls cost so far?", "Which campaigns are running?"]} /></div>}
    </>}
  </div>);
}
