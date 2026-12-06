"use client";
import { useCallback, useEffect, useState } from "react";
import { ago, api } from "@/lib/client";
import Glyph, { type GlyphName } from "@/components/Glyph";
import { DEPARTMENTS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KINDS = ["Policy", "Process", "Circular", "FAQ"];
const GLYPH: Record<string, GlyphName> = { Policy: "shield", Process: "route", Circular: "megaphone", FAQ: "speech" };

export default function Knowledge() {
  const [docs, setDocs] = useState<any[] | null>(null), [sel, setSel] = useState(""), [mode, setMode] = useState<"read" | "new">("read");
  const [q, setQ] = useState(""), [f, setF] = useState({ title: "", kind: "Policy", department: "Ward Office", body: "" }), [change, setChange] = useState("");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(() => api<any>("/api/knowledge").then((r) => setDocs(r.docs)).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); const i = setInterval(() => document.visibilityState === "visible" && load(), 7000); return () => clearInterval(i); }, [load]);
  const run = async (method: string, body?: object, query = "") => {
    setBusy(true); setMsg("");
    try { const r = await api<any>(`/api/knowledge${query}`, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); if (r.doc) { setDocs((v) => [r.doc, ...(v || []).filter((x) => x.id !== r.doc.id)]); setQ(""); setSel(r.doc.id); setMode("read"); setChange(""); setF({ title: "", kind: "Policy", department: "Ward Office", body: "" }); setMsg("Saved."); } await load(); }
    catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  const fromFile = async (file?: File) => { if (!file) return; if (file.size > 100_000) return setMsg("Use a small text file (.txt or .md)."); const text = await file.text(); setF((v) => ({ ...v, title: v.title || file.name.replace(/\.[a-z]+$/i, ""), body: text.slice(0, 2000) })); };
  const shown = (docs || []).filter((d) => !q.trim() || `${d.title} ${d.body} ${d.department} ${d.kind}`.toLowerCase().includes(q.trim().toLowerCase()));
  const d = shown.find((x) => x.id === sel) || shown[0];
  useEffect(() => { if (!sel && d) setSel(d.id); }, [sel, d]);
  return (<div className="split">
    <div>
      <div className="row"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search policies and processes" aria-label="Search knowledge base" /><button type="button" className="btn primary" onClick={() => setMode("new")}>+ Add</button></div>
      <p className="muted small">Starting documents are invented samples for the demo, not official policy.</p>
      <div className="doctiles">{!docs ? <div className="skel" role="status" aria-label="Loading" /> : shown.map((x) => <button key={x.id} className={`card doctile ${d?.id === x.id && mode === "read" ? "sel" : ""}`} onClick={() => { setSel(x.id); setMode("read"); setMsg(""); setChange(""); }}><span className="dtop"><i className={`dico k-${x.kind}`}><Glyph name={GLYPH[x.kind] || "speech"} /></i><em>{x.kind}</em></span><b>{x.title}</b><small>{x.department}</small><small className={x.sample && !x.amendments.length ? "" : "changed"}>{x.sample && !x.amendments.length ? "Sample document" : `Changed ${ago(x.updatedAt)}`}</small></button>)}</div>
    </div>
    <aside className="card detail">
      {mode === "new" ? <form onSubmit={(e) => { e.preventDefault(); run("POST", f); }}>
        <div className="between"><h3>New document</h3><button type="button" className="chip" onClick={() => setMode("read")}>Cancel</button></div>
        <label className="field">Title<input required maxLength={90} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="School zone repair priority" /></label>
        <div className="two"><label className="field">Kind<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label><label className="field">Department<select value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })}>{DEPARTMENTS.map((k) => <option key={k}>{k}</option>)}</select></label></div>
        <label className="field">Wording<textarea required rows={6} maxLength={2000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="Potholes within 200 metres of a school are repaired within 24 hours." /></label>
        <label className="field">Or load a text file<input type="file" accept=".txt,.md,text/plain" onChange={(e) => { fromFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <button className="btn primary wide" disabled={busy}>{busy ? "Checking and saving…" : "Add to knowledge base"}</button>
      </form> : d ? <>
        <div className="between"><h3 className="dhead"><i className={`dico k-${d.kind}`}><Glyph name={GLYPH[d.kind] || "speech"} /></i>{d.title}</h3><span className="state">{d.kind}</span></div>
        <p className="muted small">{d.department} · {d.id}{d.sample ? " · invented sample" : ` · added by ${d.by}`}</p>
        <p className="dbody">{d.body}</p>
        {d.amendments.map((a: any, i: number) => <div key={i} className="update"><b>Amendment {i + 1}</b><p>{a.text}</p><span className="muted small">{a.by} · {ago(a.at)}</span></div>)}
        <form className="form" onSubmit={(e) => { e.preventDefault(); run("PATCH", { id: d.id, change }); }}><label className="field">Add a change<textarea required rows={2} maxLength={600} value={change} onChange={(e) => setChange(e.target.value)} placeholder="From 1 June, repair within 36 hours." /></label>
          <div className="row"><button className="btn primary" disabled={busy}>{busy ? "…" : "Save change"}</button>{(!d.sample || d.amendments.length > 0) && <button type="button" className="btn" disabled={busy} onClick={() => run("DELETE", undefined, `?id=${d.id}`)}>{d.sample ? "Undo all changes" : "Remove document"}</button>}</div></form>
      </> : <p className="muted">Nothing matches.</p>}
      {msg && <p className="muted" role="status">{msg}</p>}
    </aside>
  </div>);
}
