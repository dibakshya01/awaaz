"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Petition() {
  const slug = decodeURIComponent(String(useParams().slug));
  const [d, setD] = useState<any>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => { api<any>(`/api/petition/${encodeURIComponent(slug)}`).then(setD).catch((e) => setErr(e.message)); }, [slug]);
  const sign = async () => {
    setBusy(true); setErr("");
    try { const r = await api<any>(`/api/petition/${encodeURIComponent(slug)}`, { method: "POST" }); setD((x: any) => ({ ...x, signed: true, petition: { ...x.petition, signatures: r.signatures } })); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const share = async () => {
    const url = location.href;
    if (navigator.share) await navigator.share({ title: "Bring Awaaz to our area", url }).catch(() => {});
    else { await navigator.clipboard.writeText(url); setCopied(true); }
  };
  if (!d) return <div className="narrow">{err ? <><p className="err">{err}</p><Link className="backlink" href="/#coverage"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Check an area</Link></> : <p className="muted">Loading…</p>}</div>;
  const { petition: p, signed, contacts } = d, goal = [50, 100, 250, 500, 1000, 5000].find((g) => g > p.signatures) || p.signatures + 1000;
  return (<div className="narrow">
    <p className="eyebrow">Citizen petition</p>
    <h2>Bring Awaaz to {p.name}</h2>
    <div className="card result">
      <p>We, the residents of {p.name}, ask our municipal body to let us report civic problems by voice, in our own language, and to tell us what happens to each report.</p>
      <p className="big"><span className="count">{p.signatures}</span> signature(s) · next goal {goal}</p>
      <div className="meter"><i style={{ width: `${Math.max(2, (p.signatures / goal) * 100)}%` }} /></div>
      <div className="row">{signed ? <span className="state Closed">✓ You have signed</span> : <button className="btn primary" disabled={busy} onClick={sign}>{busy ? "…" : "Sign the petition"}</button>}<button className="btn" onClick={share}>{copied ? "Link copied" : "Share"}</button></div>
      <p className="muted small">Only the number of signatures is shown. Pilot prototype: petitions are not yet delivered to any authority.</p>
      {err && <p className="err">{err}</p>}
    </div>
    <h3>Your area’s official contacts</h3>
    {contacts.map((c: any) => <div key={c.office} className="card result contact"><span className="state">Sample contact, not official</span><b>{c.office}</b><p>{c.email}<br />{c.phone}<br /><span className="muted small">{c.hours}</span></p></div>)}
    <p><Link className="backlink" href="/#coverage"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Check another area</Link></p>
  </div>);
}
