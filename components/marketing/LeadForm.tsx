"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client";

export default function LeadForm({ area = "" }: { area?: string }) {
  const [f, setF] = useState({ name: "", organisation: "", designation: "", email: "", phone: "", area, message: "" });
  const [consent, setConsent] = useState(false), [busy, setBusy] = useState(false), [done, setDone] = useState(""), [err, setErr] = useState("");
  const field = (k: keyof typeof f, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">{label}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} /></label>
  );
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { const r = await api<{ id: string }>("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, consent }) }); setDone(r.id); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  if (done) return (<div className="thanks"><div className="tickmark">✓</div><h3>Request received</h3><p>Reference {done}. Our team will email the case-study pack and brochure to <b>{f.email}</b> and arrange your free demo.</p><Link className="btn primary" href="/brochure">Read the brochure now</Link></div>);
  return (
    <form className="leadform" onSubmit={send}>
      <p><b>Free demo for your municipality</b></p>
      <div className="two">{field("name", "Your name", { required: true, maxLength: 60, autoComplete: "name" })}{field("designation", "Designation", { maxLength: 60 })}</div>
      {field("organisation", "Municipal organisation", { required: true, maxLength: 90, autoComplete: "organization" })}
      <div className="two">{field("email", "Official email", { required: true, type: "email", maxLength: 120, autoComplete: "email" })}{field("phone", "Phone (optional)", { type: "tel", maxLength: 20, autoComplete: "tel" })}</div>
      {field("area", "Area or jurisdiction", { required: true, maxLength: 60 })}
      <label className="field">What should the demo cover? (optional)<textarea rows={2} maxLength={500} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
      <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I agree to be contacted about Awaaz. These details are used only for that.</label>
      <button className="btn primary wide" disabled={busy || !consent}>{busy ? "Sending…" : "Request free demo"}</button>
      {err && <p className="err" role="alert">{err}</p>}
    </form>
  );
}
