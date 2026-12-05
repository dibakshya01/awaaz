"use client";
import { useCallback, useEffect, useState } from "react";
import { ago, api, playFrom } from "@/lib/client";
import { WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Campaigns() {
  const [list, setList] = useState<any[]>([]), [sel, setSel] = useState(""), [det, setDet] = useState<any>(null);
  const [title, setTitle] = useState(""), [goal, setGoal] = useState(""), [ward, setWard] = useState("All wards"), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const load = useCallback(() => api<any>("/api/campaigns").then((r) => setList(r.campaigns)).catch((e) => setErr(e.message)), []);
  const show = useCallback((id: string) => api<any>(`/api/campaigns/${id}`).then(setDet).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setDet(null); if (!sel) return; show(sel); const i = setInterval(() => show(sel), 8000); return () => clearInterval(i); }, [sel, show]);
  const post = async (key: string, path: string, body: object) => {
    setBusy(key); setErr("");
    try { const r = await api<any>(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (r.campaign) { setSel(r.campaign.id); setTitle(""); setGoal(""); } else if (sel) show(sel); load(); }
    catch (e) { setErr((e as Error).message); }
    setBusy("");
  };
  const c = det?.campaign, s = c?.synthesis;
  return (<div className="split">
    <div>
      <form className="card form" onSubmit={(e) => { e.preventDefault(); post("new", "/api/campaigns", { title, goal, ward }); }}>
        <b>Launch a voice campaign</b>
        <label className="field">Title<input required maxLength={90} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Evening market on the main road" /></label>
        <label className="field">What do you want to learn?<textarea required rows={2} maxLength={500} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Should the weekend market move off the road, and what worries people?" /></label>
        <label className="field">Audience<select value={ward} onChange={(e) => setWard(e.target.value)}><option>All wards</option>{WARDS.map((w) => <option key={w}>{w}</option>)}</select></label>
        <button className="btn primary" disabled={busy === "new"}>{busy === "new" ? "Writing the question…" : "Write in 3 languages and launch"}</button>
      </form>
      {err && <p className="err">{err}</p>}
      {list.map((x) => <button key={x.id} className={`card issue ${sel === x.id ? "sel" : ""}`} onClick={() => setSel(x.id)}><span className="score">{x.responseCount}</span><span className="grow"><b>{x.title}</b><span className="muted small">{x.ward} · {x.status} · {ago(x.createdAt)}</span></span></button>)}
    </div>
    {c ? <aside className="card detail">
      <div className="between"><h3>{c.title}</h3><span className="state">{c.status}</span></div>
      {(["en", "hi", "bn"] as const).map((l) => <div key={l} className="row"><button className="chip" onClick={() => playFrom(`/api/campaigns/${c.id}/speech?lang=${l}`).catch((e) => setErr(e.message))}>▶ {l}</button><span>{c.questions[l]}</span></div>)}
      <div className="row"><button className="btn primary" disabled={busy === "syn" || !c.responseCount} onClick={() => post("syn", `/api/campaigns/${c.id}`, { action: "synthesise" })}>{busy === "syn" ? "Clustering…" : `Find themes in ${c.responseCount} voices`}</button>{c.status === "live" && <button className="btn" onClick={() => post("close", `/api/campaigns/${c.id}`, { action: "close" })}>Close</button>}</div>
      {s && <>
        <div className="update"><p>{s.briefing}</p><button className="chip" onClick={() => playFrom(`/api/campaigns/${c.id}/speech?briefing=1&v=${encodeURIComponent(s.at)}`).catch((e) => setErr(e.message))}>▶ Hear the briefing</button></div>
        <div className="pills">{Object.entries(s.stance).map(([k, v]) => <span key={k}>{k}: {v as number}</span>)}{Object.entries(s.languages).map(([k, v]) => <span key={k}>{k}: {v as number}</span>)}</div>
        {s.themes.map((th: any, i: number) => <div key={i} className="theme"><div className="between"><b>{i + 1}. {th.name}</b><span>{th.count} · {th.share}%</span></div><div className="meter"><i style={{ width: `${th.share}%` }} /></div><p className="muted small">“{th.example}” · {th.sentiment}</p><p className="small">→ {th.recommendedAction}</p></div>)}
        <p className="muted small">Counts come from embedding clusters over {s.responses} voices; names and actions are written by Gemini.</p>
      </>}
      <details><summary>Latest voices ({det.responses.length})</summary>{det.responses.map((r: any) => <p key={r.id} className="small"><b>{r.language} · {r.stance}</b> {r.transcript}{r.synthetic && <span className="muted"> (synthetic)</span>}</p>)}</details>
    </aside> : <p className="muted">Select or launch a campaign.</p>}
  </div>);
}
