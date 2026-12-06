"use client";
import PoweredBy from "@/components/PoweredBy";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AgentCard from "@/components/AgentCard";
import Campaigns from "@/components/control/Campaigns";
import Knowledge from "@/components/control/Knowledge";
import Metrics from "@/components/control/Metrics";
import Overview from "@/components/control/Overview";
import Queue from "@/components/control/Queue";
import Glyph from "@/components/Glyph";
import Guide from "@/components/Guide";
import LiveCall from "@/components/LiveCall";
import { useAuth, useCityTab } from "@/components/Shell";
import { api, ms, usd } from "@/lib/client";
import { label } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Control() {
  const { user, ready, setUser } = useAuth();
  const officer = user?.role === "officer";
  const [d, setD] = useState<any>(null), [err, setErr] = useState("");
  const { tab, setTab } = useCityTab();
  const [wardPick, setWardPick] = useState("");
  const [demo, setDemo] = useState(false), [entering, setEntering] = useState(false);
  useEffect(() => { if (ready && !officer) api<any>("/api/auth").then((a) => setDemo(!!a.demoOfficer)).catch(() => {}); }, [ready, officer]);
  const enter = async () => { setEntering(true); setErr(""); try { const r = await api<any>("/api/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "demo", role: "officer" }) }); setUser(r.user); } catch (e) { setErr((e as Error).message); } setEntering(false); };
  const load = useCallback(() => api<any>("/api/dashboard/leadership").then((x) => { setD(x); setErr(""); }).catch((e) => { setErr(e.message); if (/officer access/i.test(e.message)) setUser(null); }), [setUser]);
  useEffect(() => { if (!officer) return; load(); const i = setInterval(() => document.visibilityState === "visible" && load(), 12000); return () => clearInterval(i); }, [officer, load]);

  if (!ready) return <div className="narrow"><div className="skel" role="status" aria-label="Loading" /></div>;
  if (!officer) return (<div className="narrow"><h2>Control Room</h2><div className="card form"><p>This is the city side, for municipal officers. Roles are enforced on the server.</p>{demo && <button type="button" className="btn primary wide" disabled={entering} onClick={enter}>{entering ? "Opening…" : "Enter as demo officer"}</button>}<Link className={`btn ${demo ? "" : "primary"} wide`} href="/login?as=officer">Log in as a municipal organisation</Link>{err && <p className="err">{err}</p>}</div></div>);

  const u = d?.metrics.steps.find((s: any) => s.step === "understand"), live = d?.metrics.steps.find((s: any) => s.step === "live_turn");
  return (<div className="wide-page">
    <div className="between"><h2 className="hgem">Control Room<PoweredBy small /></h2><span className="muted small">{user.org}</span></div>
    {err && <p className="err">{err}</p>}
    {!d ? <div className="skel" role="status" aria-label="Loading" /> : <>
      {(tab === "queue" || tab === "metrics") && <><div className="stats six">
        <div className="card kpi"><i className="kico"><Glyph name="inbox" /></i><b>{d.totals.open}</b><span>Open · <em className={d.totals.overdue ? "late" : ""}>{d.totals.overdue} overdue</em></span></div>
        <div className="card kpi"><i className="kico"><Glyph name="check" /></i><b>{d.totals.closed}</b><span>Closed for good · {d.totals.resolved} in 48 h window</span></div>
        <div className="card kpi"><i className="kico"><Glyph name="spark" /></i><b>{ms(u?.classifiedP50)}</b><span>Classified p50 · e2e p95 {ms(u?.e2eP95)}</span></div>
        <div className="card kpi"><i className="kico"><Glyph name="phone" /></i><b>{ms(live?.ttftP50)}</b><span>Live voice reply p50</span></div>
        <div className="card kpi"><i className="kico"><Glyph name="coin" /></i><b>{usd(d.metrics.totalCostUsd)}</b><span>{d.metrics.totalCalls} model calls</span></div>
        <div className="card kpi"><i className="kico"><Glyph name="mic" /></i><b>{u ? usd(u.avgCostUsd) : "–"}</b><span>To understand one spoken report</span></div>
      </div>
      {d.alerts.length > 0 && <div className="alerts">{d.alerts.map((a: any) => <span key={a.ticketId} className={a.emergency ? "bad" : ""}><Glyph name={a.emergency ? "alert" : "pulse"} /><b>{a.emergency ? "Emergency" : "Emerging"}</b> {label(a.subCategory)} · {a.ward} · {a.open} open, {a.fresh} in 3 weeks</span>)}</div>}</>}
      <div key={tab} className="tabpane">
      {tab === "queue" && <><AgentCard who="queue">Ask for priorities by voice, or work the list below. Try: open the top ticket, mark it in progress, attach a sample photo as proof, mark it closed.</AgentCard><Queue d={d} reload={load} ward0={wardPick} /></>}
      {tab === "overview" && <Overview d={d} open={(w) => { setWardPick(w); setTab("queue"); window.scrollTo(0, 0); }} />}
      {tab === "knowledge" && <><AgentCard who="knowledge">Ask what the rule is, or say the change you want. Nothing is added or altered until you tap Confirm.</AgentCard><Knowledge /></>}
      {tab === "campaigns" && <><AgentCard who="campaigns">Ask for results, or tell me the question you want to put to a ward. I read it back before launching.</AgentCard><Campaigns /></>}
      {tab === "voice" && <div className="narrow"><Guide title="Run the ward by voice">Tap the phone and ask. Anything that changes data waits for your Confirm tap.</Guide><LiveCall role="officer" who="voice" hints={["What are the top three priorities?", "How much have the AI calls cost so far?", "Which campaigns are running?"]} /></div>}
      {tab === "metrics" && <><AgentCard who="metrics">Latency, tokens and cost for model calls. Ask me, or click a row below for the detail.</AgentCard><Metrics d={d} /></>}
      </div>
    </>}
  </div>);
}
