"use client";
import Glyph, { type GlyphName } from "@/components/Glyph";
import { useEffect, useState } from "react";
import { ago, api, playFrom, shrinkImage } from "@/lib/client";
import { mapEmbed, mapLink, mapQuery } from "@/lib/geo";
import { STATE_LABEL, TRANSITIONS } from "@/lib/lifecycle";
import { label, WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KIND: Record<string, GlyphName> = { road: "pothole", water: "drop", streetlight: "bulb", garbage: "trash", drainage: "rain", encroachment: "alert", other: "pin" };
const LANG: Record<string, string> = { en: "English", hi: "Hindi", bn: "Bengali", ta: "Tamil", mr: "Marathi" };
const VIEWS: [string, string][] = [["open", "Open"], ["Resolved", "Objection window"], ["Closed", "Closed"], ["all", "All"]];
export default function Queue({ d, reload, ward0 = "" }: { d: any; reload: () => void; ward0?: string }) {
  const [ward, setWard] = useState(ward0), [state, setState] = useState("open"), [sel, setSel] = useState(""), [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const [found, setFound] = useState<{ rows: any[]; total: number } | null>(null);
  const filtering = !!needle || !!ward || state !== "open";
  useEffect(() => {
    if (!filtering) { setFound(null); return; }
    const wait = setTimeout(() => api<any>(`/api/tickets?${new URLSearchParams({ q: needle, ward, state })}`).then(setFound).catch(() => setFound(null)), 250);
    return () => clearTimeout(wait);
  }, [needle, ward, state, filtering, d.totals.total, d.totals.open]);
  const rows = found ? found.rows : d.queue.filter((t: any) => needle ? `${t.id} ${t.summary} ${t.subCategory.replace(/_/g, " ")} ${t.ward}`.toLowerCase().includes(needle) : (!ward || t.ward === ward) && (state === "all" || (state === "open" ? !["Resolved", "Closed"].includes(t.status) : t.status === state)));
  const wanted = /^aw-[a-f0-9]{10}$/.test(needle) ? needle.toUpperCase() : "";
  // Open on the highest-ranked real report, which carries a full agent trace; sample replay rows do not.
  useEffect(() => { if (!sel && rows[0]) setSel((rows.find((x: any) => !x.synthetic && !x.seed) || rows[0]).id); }, [sel, rows]);
  useEffect(() => { if (wanted) setSel(wanted); }, [wanted]);
  const t = rows.find((x: any) => x.id === sel) || d.queue.find((x: any) => x.id === sel) || (sel ? { id: sel, updatedAt: "" } : rows[0]);
  const groups: Record<string, any[]> = {};
  for (const x of d.queue) if (x.frequency > 0 && (!ward || x.ward === ward)) (groups[x.clusterKey] ||= []).push(x);
  const bubbles = Object.values(groups).map((g) => ({ top: g[0], severity: g.reduce((a, x) => a + x.severity, 0) / g.length })).sort((a, b) => b.top.frequency - a.top.frequency);
  const maxF = Math.max(5, ...bubbles.map((b) => b.top.frequency));
  return (<div className="split">
    <div>
      <div className="card matrix chart"><b>Priority matrix</b><span className="muted small">Severity against how many people reported it. One bubble per issue; tap one to open it.</span>
        <svg viewBox="0 0 420 220">
          <rect className="zone" x="222" y="14" width="190" height="100" rx="10" /><text className="zl" x="404" y="30" textAnchor="end">Act first</text><text x="6" y="12">Severity</text>
          {[1, 2, 3, 4, 5].map((s) => <g key={s}><line x1="30" x2="410" y1={196 - (s - 1) * 42} y2={196 - (s - 1) * 42} /><text x="12" y={200 - (s - 1) * 42}>{s}</text></g>)}
          {bubbles.map((b: any) => <circle key={b.top.id} cx={48 + (Math.sqrt(b.top.frequency - 1) / Math.sqrt(maxF - 1)) * 330} cy={196 - (b.severity - 1) * 42} r={Math.min(17, 3.5 + Math.sqrt(b.top.frequency) * 1.4)} className={`s${Math.round(b.severity)} ${t?.clusterKey === b.top.clusterKey ? "sel" : ""}`} onClick={() => setSel(b.top.id)}><title>{label(b.top.subCategory)} · {b.top.ward}: {b.top.frequency} voice(s), average severity {b.severity.toFixed(1)}, top score {b.top.priorityScore}</title></circle>)}
          <text x="320" y="217">Frequency →</text>
        </svg>
      </div>
      <div className="qtools">
        <input className="queue-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by ticket id or words" aria-label="Search tickets" />
        <select value={ward} aria-label="Ward" onChange={(e) => setWard(e.target.value)}><option value="">All wards</option>{WARDS.map((w) => <option key={w}>{w}</option>)}</select>
      </div>
      <div className="between qbar"><div className="seg" role="group" aria-label="Which tickets to show">{VIEWS.map(([v, name]) => <button type="button" key={v} aria-pressed={state === v} onClick={() => setState(v)}>{name}</button>)}</div><span className="muted small">{found ? found.total : rows.length} tickets</span></div>
      <div className="queue">{rows.slice(0, 80).map((x: any) => <button key={x.id} className={`card issue ${t?.id === x.id ? "sel" : ""}`} onClick={() => setSel(x.id)}>
        <i className={`kind s${x.severity}`}><Glyph name={KIND[x.type] || "pin"} /></i>
        <span className="grow"><span className="phead"><b>{label(x.subCategory)}</b><span className="ptag"><Glyph name="pin" />{x.ward}</span>{x.emergency && <span className="urgentpill"><Glyph name="alert" />Emergency</span>}{x.objections > 0 && <span className="urgentpill warn">Objected</span>}</span><span className="clip">{x.summary}</span><span className="muted small">{x.id} · {x.department || "Not routed"} · {ago(x.createdAt)}{(x.seed || x.synthetic) && " · Sample data"}</span></span>
        <span className="qside"><span className={`pscore s${x.severity}`} title="Priority = severity × ln(1 + reports)"><b>{x.priorityScore || "–"}</b><small>Priority</small></span><span className={`state ${x.status}`}>{STATE_LABEL[x.status as keyof typeof STATE_LABEL]}</span></span>
      </button>)}</div>
    </div>
    {t ? <Loader key={t.id} id={t.id} version={t.updatedAt} reload={reload} /> : <p className="muted">Nothing here.</p>}
  </div>);
}

function Loader({ id, version, reload }: { id: string; version: string; reload: () => void }) {
  const [t, setT] = useState<any>(null), [err, setErr] = useState(""), [n, setN] = useState(0);
  useEffect(() => { api<any>(`/api/ticket/${id}`).then((r) => setT(r.ticket)).catch((e) => setErr(e.message)); }, [id, version, n]);
  if (!t) return <aside className="card detail"><p className="muted">{err || "Loading…"}</p></aside>;
  return <Detail t={t} reload={() => { setN((v) => v + 1); reload(); }} />;
}

const FLOW = ["New", "Routed", "InProgress", "Resolved", "Closed"];
/** How long is left before the deadline, for tickets that are still open. */
function due(t: any) {
  if (!t.slaDueAt || ["Resolved", "Closed"].includes(t.status)) return null;
  const h = Math.round((Date.parse(t.slaDueAt) - Date.now()) / 3600_000);
  return <span className={`duepill ${h < 0 ? "late" : h < 12 ? "soon" : ""}`}>{h < 0 ? `overdue by ${-h} h` : `${h} h left`}</span>;
}

function Detail({ t, reload }: { t: any; reload: () => void }) {
  const [note, setNote] = useState(""), [after, setAfter] = useState<Blob | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [blocked, setBlocked] = useState<any>(null);
  const sample = async (which: string) => { try { setBlocked(null); setAfter(await (await fetch(`/samples/pothole-${which}.jpg`)).blob()); } catch { setMsg("Could not load the sample photo"); } };
  const move = async (to: string, override = false) => {
    setBusy(true); setMsg("");
    const f = new FormData(); f.set("to", to); f.set("note", note); if (after) f.set("after", after, "after.jpg"); if (override) f.set("override", "true");
    try {
      const r = await api<any>(`/api/ticket/${t.id}/status`, { method: "POST", body: f });
      if (r.blocked) setBlocked(r.blocked); else { setBlocked(null); setNote(""); setAfter(null); setMsg(`Citizen told (${r.update.channel} ${r.update.delivery}): ${r.update.message}`); reload(); }
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  return (<aside className="card detail">
    <div className="between"><h3 className="dhead"><i className={`kind s${t.severity}`}><Glyph name={KIND[t.type] || "pin"} /></i><span>{t.id}<small>{label(t.subCategory)} · {t.ward}</small></span></h3><span className={`state ${t.status}`}>{STATE_LABEL[t.status as keyof typeof STATE_LABEL]}</span></div>
    <ol className="stepper" aria-label="Ticket progress">{FLOW.map((st, i) => <li key={st} className={i < FLOW.indexOf(t.status) ? "done" : i === FLOW.indexOf(t.status) ? "on" : ""}><i />{STATE_LABEL[st as keyof typeof STATE_LABEL]}</li>)}</ol>
    <p className="big dsum">{t.summary}</p>
    {t.transcript && <div className="heardq"><span className="btag"><Glyph name="mic" />What the citizen said</span><blockquote lang={t.language}>{t.transcript}</blockquote></div>}
    {(t.emergency || t.objections > 0) && <div className="row">{t.emergency && <span className="urgentpill"><Glyph name="alert" />Emergency</span>}{t.objections > 0 && <span className="urgentpill warn">Resident objected to closure</span>}</div>}
    <dl className="facts"><div className={t.severity >= 5 ? "bad" : ""}><dt>Severity</dt><dd>{t.severity} of 5<small> · model says {t.modelSeverity}</small></dd></div><div><dt>Voices</dt><dd>{t.frequency || 0}</dd></div><div><dt>Tone</dt><dd>{label(t.sentiment || "unknown")}</dd></div><div><dt>Language</dt><dd>{LANG[t.language] || t.language}</dd></div>{t.redactions > 0 && <div><dt>Personal details hidden</dt><dd>{t.redactions}</dd></div>}</dl>
    <div className="owner"><i className="hico"><Glyph name="building" /></i><div><b>{t.department || "Not routed yet"}</b>{t.collaborators?.length > 0 && <span> with {t.collaborators.join(", ")}</span>}<p className="muted small">{t.routingReason}</p></div><div className="ownerdue">{t.slaDueAt && <span className="muted small">due {new Date(t.slaDueAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}{due(t)}</div></div>
    <div className="photos">{t.hasStoredPhoto && <figure><img src={`/api/ticket/${t.id}/media?kind=image`} alt="Citizen photo" /><figcaption>before</figcaption></figure>}{t.hasAfterPhoto && <figure><img src={`/api/ticket/${t.id}/media?kind=after`} alt="Resolution photo" /><figcaption>after</figcaption></figure>}</div>
    <details className="where"><summary><Glyph name="pin" /> {t.geo ? "Reported location" : `Ward area: ${t.ward}`}</summary><iframe title="Ticket location map" src={mapEmbed(mapQuery(t.geo, t.ward), t.geo ? 16 : 13)} loading="lazy" /><a className="small" href={mapLink(mapQuery(t.geo, t.ward))} target="_blank" rel="noopener">Open in Google Maps ↗</a></details>
    {t.verification && <p className={`verdict ${t.verification.verdict}`}>Photo check: {t.verification.verdict.replace("_", " ")} · {t.verification.reason}{t.verification.officerOverride && " (officer override)"}</p>}
    {t.agentTrace?.length > 0 && <details><summary>Agent trace ({t.agentTrace.length})</summary><ul className="steps plain">{t.agentTrace.map((s: any, i: number) => <li key={i}><Glyph name="check" /><span><b>{label(s.tool).replace(/sla/i, "deadline")}</b>{s.result}</span></li>)}</ul></details>}
    <details><summary>Lifecycle</summary><ul className="steps plain">{t.lifecycle.map((l: any, i: number) => <li key={i}><Glyph name="timer" /><span><b>{STATE_LABEL[l.state as keyof typeof STATE_LABEL] || l.state}</b>{l.by} · {ago(l.at)}{l.note ? ` · ${l.note}` : ""}</span></li>)}</ul></details>
    {t.updates?.length > 0 && <div className="update"><p>{t.updates.at(-1).message}</p><button className="chip" onClick={() => playFrom(`/api/ticket/${t.id}/speech?i=${t.updates.length - 1}`).catch((e) => setMsg(e.message))}><Glyph name="volume" /> Hear the callback</button></div>}
    {t.status === "Resolved" && <p className="muted small">Marked closed. The resident can object until {(t.objectUntil || "").slice(0, 16).replace("T", " ")} UTC; after that it closes for good.</p>}
    {TRANSITIONS[t.status as keyof typeof TRANSITIONS].some((x) => x !== "Closed") && <div className="form">
      <label className="field">Note to citizen<input value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} /></label>
      {t.status === "InProgress" && <label className="field">Resolution photo (Gemini checks it)<input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setAfter(await shrinkImage(f)); } catch (x) { setMsg((x as Error).message); } } }} /></label>}
      {t.status === "InProgress" && t.type === "road" && <div className="gchips"><span className="muted small">No photo to hand? Synthetic samples:</span><button type="button" className="chip" onClick={() => sample("before")}>Unchanged road</button><button type="button" className="chip" onClick={() => sample("after")}>Repaired road</button>{after && <span className="urgentpill ok"><Glyph name="check" />Photo attached</span>}</div>}
      <div className="row">{TRANSITIONS[t.status as keyof typeof TRANSITIONS].filter((x) => x !== "Closed").map((s) => <button key={s} className="btn primary" disabled={busy} onClick={() => move(s)}>{busy ? "…" : s === "InProgress" && t.status === "Resolved" ? "Reopen" : s === "Resolved" ? "Mark closed" : `Mark ${STATE_LABEL[s].toLowerCase()}`}</button>)}</div>
      {blocked && <div className="verdict not_fixed"><p>{blocked.verdict === "not_fixed" ? "Gemini does not think this is fixed" : "Gemini could not confirm the fix from this photo"}: {blocked.reason}</p><button className="btn" onClick={() => move("Resolved", true)}>Override and close (recorded)</button></div>}
    </div>}
    {msg && <p className="muted">{msg}</p>}
  </aside>);
}
