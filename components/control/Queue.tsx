"use client";
import Glyph from "@/components/Glyph";
import { useEffect, useState } from "react";
import { ago, api, playFrom, shrinkImage } from "@/lib/client";
import { Citizen } from "@/components/Avatar";
import { mapEmbed, mapLink, mapQuery } from "@/lib/geo";
import { STATE_LABEL, TRANSITIONS } from "@/lib/lifecycle";
import { label, WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Queue({ d, reload }: { d: any; reload: () => void }) {
  const [ward, setWard] = useState(""), [state, setState] = useState("open"), [sel, setSel] = useState(""), [q, setQ] = useState("");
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
      <div className="card matrix"><b>Priority matrix · severity × frequency</b><span className="muted small"> one bubble per issue cluster</span>
        <svg viewBox="0 0 420 220">
          <rect className="zone" x="222" y="14" width="190" height="100" rx="10" /><text className="zl" x="404" y="30" textAnchor="end">act first</text><text x="6" y="12">severity</text>
          {[1, 2, 3, 4, 5].map((s) => <g key={s}><line x1="30" x2="410" y1={196 - (s - 1) * 42} y2={196 - (s - 1) * 42} /><text x="12" y={200 - (s - 1) * 42}>{s}</text></g>)}
          {bubbles.map((b: any) => <circle key={b.top.id} cx={48 + (Math.sqrt(b.top.frequency - 1) / Math.sqrt(maxF - 1)) * 330} cy={196 - (b.severity - 1) * 42} r={Math.min(17, 3.5 + Math.sqrt(b.top.frequency) * 1.4)} className={`s${Math.round(b.severity)} ${t?.clusterKey === b.top.clusterKey ? "sel" : ""}`} onClick={() => setSel(b.top.id)}><title>{label(b.top.subCategory)} · {b.top.ward}: {b.top.frequency} voice(s), average severity {b.severity.toFixed(1)}, top score {b.top.priorityScore}</title></circle>)}
          <text x="320" y="217">frequency →</text>
        </svg>
      </div>
      <input className="queue-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by ticket id or words" aria-label="Search tickets" />
      <div className="row"><select value={ward} onChange={(e) => setWard(e.target.value)}><option value="">All wards</option>{WARDS.map((w) => <option key={w}>{w}</option>)}</select>
        <select value={state} onChange={(e) => setState(e.target.value)}><option value="open">Open</option><option value="all">All</option><option value="Resolved">In objection window</option><option value="Closed">Closed</option></select><span className="muted small">{found ? found.total : rows.length} tickets</span></div>
      <div className="queue">{rows.slice(0, 80).map((x: any) => <button key={x.id} className={`card issue ${t?.id === x.id ? "sel" : ""}`} onClick={() => setSel(x.id)}>
        <span className={`score s${x.severity}`}>{x.priorityScore || "–"}</span><Citizen id={x.id} />
        <span className="grow"><b>{label(x.subCategory)} · {x.ward}</b><span className="clip">{x.summary}</span><span className="muted small">{x.id} · {x.department} · {ago(x.createdAt)}{(x.seed || x.synthetic) && " · sample data"}</span></span>
        <span className={`state ${x.status}`}>{x.emergency && "⚠ "}{STATE_LABEL[x.status as keyof typeof STATE_LABEL]}</span>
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
    <div className="between"><h3>{t.id}</h3><span className={`state ${t.status}`}>{STATE_LABEL[t.status as keyof typeof STATE_LABEL]}</span></div>
    <ol className="stepper" aria-label="Ticket progress">{FLOW.map((st, i) => <li key={st} className={i < FLOW.indexOf(t.status) ? "done" : i === FLOW.indexOf(t.status) ? "on" : ""}><i />{STATE_LABEL[st as keyof typeof STATE_LABEL]}</li>)}</ol>
    <div className="reporter"><Citizen id={t.id} size={46} /><p className="big">{t.summary}</p></div>
    {t.transcript && <blockquote>{t.transcript}</blockquote>}
    <div className="pills"><span>severity {t.severity} (model {t.modelSeverity})</span><span>{t.frequency || 0} voice(s)</span><span>{t.sentiment}</span><span>{t.language}</span>{t.emergency && <span className="bad">emergency</span>}{t.objections > 0 && <span className="bad">resident objected</span>}{t.redactions > 0 && <span>{t.redactions} redacted</span>}</div>
    <p><b>{t.department}</b>{t.collaborators?.length > 0 && ` + ${t.collaborators.join(", ")}`} · due {t.slaDueAt?.slice(0, 16).replace("T", " ")} UTC {due(t)}<br /><span className="muted small">{t.routingReason}</span></p>
    <div className="photos">{t.hasStoredPhoto && <figure><img src={`/api/ticket/${t.id}/media?kind=image`} alt="Citizen photo" /><figcaption>before</figcaption></figure>}{t.hasAfterPhoto && <figure><img src={`/api/ticket/${t.id}/media?kind=after`} alt="Resolution photo" /><figcaption>after</figcaption></figure>}</div>
    <details className="where"><summary><Glyph name="pin" /> {t.geo ? "Reported location" : `Ward area: ${t.ward}`}</summary><iframe title="Ticket location map" src={mapEmbed(mapQuery(t.geo, t.ward), t.geo ? 16 : 13)} loading="lazy" /><a className="small" href={mapLink(mapQuery(t.geo, t.ward))} target="_blank" rel="noopener">Open in Google Maps ↗</a></details>
    {t.verification && <p className={`verdict ${t.verification.verdict}`}>Photo check: {t.verification.verdict.replace("_", " ")} · {t.verification.reason}{t.verification.officerOverride && " (officer override)"}</p>}
    {t.agentTrace?.length > 0 && <details><summary>Agent trace ({t.agentTrace.length})</summary><ul className="steps">{t.agentTrace.map((s: any, i: number) => <li key={i}><code>{s.tool}</code> {s.result}</li>)}</ul></details>}
    <details><summary>Lifecycle</summary><ul className="steps">{t.lifecycle.map((l: any, i: number) => <li key={i}><code>{l.state}</code> {l.by} · {ago(l.at)} {l.note}</li>)}</ul></details>
    {t.updates?.length > 0 && <div className="update"><p>{t.updates.at(-1).message}</p><button className="chip" onClick={() => playFrom(`/api/ticket/${t.id}/speech?i=${t.updates.length - 1}`).catch((e) => setMsg(e.message))}>▶ Hear the callback</button></div>}
    {t.status === "Resolved" && <p className="muted small">Marked closed. The resident can object until {(t.objectUntil || "").slice(0, 16).replace("T", " ")} UTC; after that it closes for good.</p>}
    {TRANSITIONS[t.status as keyof typeof TRANSITIONS].some((x) => x !== "Closed") && <div className="form">
      <label className="field">Note to citizen<input value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} /></label>
      {t.status === "InProgress" && <label className="field">Resolution photo (Gemini checks it)<input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setAfter(await shrinkImage(f)); } catch (x) { setMsg((x as Error).message); } } }} /></label>}
      {t.status === "InProgress" && t.type === "road" && <div className="gchips"><span className="muted small">No photo to hand? Synthetic samples:</span><button type="button" className="chip" onClick={() => sample("before")}>Unchanged road</button><button type="button" className="chip" onClick={() => sample("after")}>Repaired road</button>{after && <span className="muted small">✓ photo attached</span>}</div>}
      <div className="row">{TRANSITIONS[t.status as keyof typeof TRANSITIONS].filter((x) => x !== "Closed").map((s) => <button key={s} className="btn primary" disabled={busy} onClick={() => move(s)}>{busy ? "…" : s === "InProgress" && t.status === "Resolved" ? "Reopen" : s === "Resolved" ? "Mark closed" : `Mark ${STATE_LABEL[s].toLowerCase()}`}</button>)}</div>
      {blocked && <div className="verdict not_fixed"><p>{blocked.verdict === "not_fixed" ? "Gemini does not think this is fixed" : "Gemini could not confirm the fix from this photo"}: {blocked.reason}</p><button className="btn" onClick={() => move("Resolved", true)}>Override and close (recorded)</button></div>}
    </div>}
    {msg && <p className="muted">{msg}</p>}
  </aside>);
}
