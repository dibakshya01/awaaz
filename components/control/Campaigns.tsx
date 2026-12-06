"use client";
import { useCallback, useEffect, useState } from "react";
import { ago, api, playFrom } from "@/lib/client";
import Glyph from "@/components/Glyph";
import { WARDS } from "@/lib/taxonomy";

const LANG: Record<string, string> = { en: "English", hi: "Hindi", bn: "Bengali", ta: "Tamil", mr: "Marathi" };
const STANCE: Record<string, string> = { support: "c5", oppose: "c4", mixed: "c2", neutral: "c7" };
function Share({ title, rows, tone }: { title: string; rows: [string, number][]; tone?: Record<string, string> }) {
  const sum = rows.reduce((a, [, v]) => a + v, 0) || 1, sorted = [...rows].sort((a, b) => b[1] - a[1]);
  return <div className="share"><h4>{title}</h4>
    <div className="stack" role="img" aria-label={title}>{sorted.map(([k, v], i) => <i key={k} className={tone?.[k] || `c${i % 8}`} style={{ flexGrow: Math.max(0.01, v / sum) }} title={`${k}: ${v}`} />)}</div>
    <ul className="legend slim">{sorted.map(([k, v], i) => <li key={k}><i className={tone?.[k] || `c${i % 8}`} /><span>{LANG[k] || k.replace(/^\w/, (c) => c.toUpperCase())}</span><b>{v}</b><small>{Math.round((v / sum) * 100)}%</small></li>)}</ul></div>;
}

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
      {list.length > 0 && <h4 className="listhead">Campaigns <span>{list.filter((x) => x.status === "live").length} live · {list.reduce((a, x) => a + x.responseCount, 0)} voices</span></h4>}
      {list.map((x) => <button key={x.id} className={`card issue crow ${sel === x.id ? "sel" : ""}`} onClick={() => setSel(x.id)}><span className="cvoices"><b>{x.responseCount}</b><small>{x.responseCount === 1 ? "voice" : "voices"}</small></span><span className="grow"><b>{x.title}</b><span className="muted small"><Glyph name="pin" />{x.ward} · {ago(x.createdAt)}</span><span className="htrack"><i style={{ width: `${(x.responseCount / Math.max(1, ...list.map((y) => y.responseCount))) * 100}%` }} /></span></span><span className={`live ${x.status}`}>{x.status === "live" ? "Live" : "Closed"}</span></button>)}
    </div>
    {c ? <aside className="card detail">
      <div className="between"><h3>{c.title}</h3><span className={`live ${c.status}`}>{c.status === "live" ? "Live" : "Closed"}</span></div>
      <p className="muted small">The question citizens hear, in three languages</p>
      <div className="qlist">{(["en", "hi", "bn"] as const).map((l) => <div key={l}><button className="chip" aria-label={`Play the question in ${LANG[l]}`} onClick={() => playFrom(`/api/campaigns/${c.id}/speech?lang=${l}`).catch((e) => setErr(e.message))}><Glyph name="volume" />{LANG[l]}</button><span lang={l}>{c.questions[l]}</span></div>)}</div>
      <div className="row"><button className="btn primary" disabled={busy === "syn" || !c.responseCount} onClick={() => post("syn", `/api/campaigns/${c.id}`, { action: "synthesise" })}>{busy === "syn" ? "Clustering…" : `Find themes in ${c.responseCount} voices`}</button>{c.status === "live" && <button className="btn" onClick={() => post("close", `/api/campaigns/${c.id}`, { action: "close" })}>Close</button>}</div>
      {s && <>
        <div className="brief"><span className="btag"><Glyph name="spark" />Briefing for the commissioner</span><p>{s.briefing}</p><button className="chip" onClick={() => playFrom(`/api/campaigns/${c.id}/speech?briefing=1&v=${encodeURIComponent(s.at)}`).catch((e) => setErr(e.message))}><Glyph name="volume" />Hear the briefing</button></div>
        <div className="shares"><Share title="Where people stand" rows={Object.entries(s.stance) as [string, number][]} tone={STANCE} /><Share title="Languages spoken" rows={Object.entries(s.languages) as [string, number][]} /></div>
        <h4 className="listhead">What people said <span>{s.themes.length} themes</span></h4>
        {s.themes.map((th: any, i: number) => <div key={i} className="theme2"><span className="tno">{i + 1}</span><div className="grow"><div className="between"><b>{th.name}</b><span className="tshare"><b>{th.share}%</b> · {th.count} {th.count === 1 ? "voice" : "voices"}</span></div><div className="meter"><i style={{ width: `${th.share}%` }} /></div><blockquote>“{th.example}”<small>{th.sentiment}</small></blockquote><p className="act"><Glyph name="route" /><span><b>Suggested action</b>{th.recommendedAction}</span></p></div></div>)}
        <p className="muted small">Counts come from embedding clusters over {s.responses} voices; names and actions are written by Gemini.</p>
      </>}
      <details><summary>Latest voices ({det.responses.length})</summary>{det.responses.map((r: any) => <div key={r.id} className="vrow"><span className="vtags"><em>{LANG[r.language] || r.language}</em><em className={`st ${r.stance}`}>{r.stance}</em>{r.synthetic && <em className="syn">synthetic</em>}</span><p lang={r.language}>{r.transcript}</p></div>)}</details>
    </aside> : <p className="muted">Select or launch a campaign.</p>}
  </div>);
}
