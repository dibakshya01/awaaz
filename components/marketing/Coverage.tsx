"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CitizenIcon, CityIcon } from "@/components/Icons";
import { api } from "@/lib/client";
import LeadForm from "./LeadForm";
import WorldMap from "./WorldMap";

interface Result { name: string; slug: string; onboarded: boolean; coords: [number, number] | null; petition: { signatures: number } | null }

export default function Coverage() {
  const router = useRouter();
  const [q, setQ] = useState(""), [res, setRes] = useState<Result | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [step, setStep] = useState<"" | "who" | "official">("");
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => { if (res) answer.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [res, step]);
  const check = async (e: React.FormEvent) => {
    e.preventDefault(); if (!q.trim()) return;
    setBusy(true); setErr(""); setRes(null); setStep("");
    try { const [r] = await Promise.all([api<Result>(`/api/coverage?area=${encodeURIComponent(q)}`), new Promise((ok) => setTimeout(ok, 900))]); setRes(r); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  const petition = async () => {
    if (!res) return; setBusy(true); setErr("");
    try { const r = await api<{ slug: string }>("/api/petition", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ area: res.name }) }); router.push(`/areas/${encodeURIComponent(r.slug)}`); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  return (
    <section className="coverage" id="coverage">
      <p className="eyebrow">Coverage</p>
      <h2>Is Awaaz in your area yet?</h2>
      <form className="checker" onSubmit={check}>
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} placeholder="Type your ward, town or city" aria-label="Your area" />
        <button className="btn primary" disabled={busy || !q.trim()}>{busy && !res ? "Checking…" : "Check my area"}</button>
      </form>
      <div className="mapwrap"><WorldMap target={res?.coords ?? null} status={busy && !res ? "scanning" : res ? (res.onboarded ? "on" : "off") : "idle"} /><p className="maplegend"><i className="dot live" /> Pilot footprint (sample): Kolkata wards</p></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div aria-live="polite" ref={answer}>
        {res?.onboarded && <div className="card verdictcard yes"><h3>✓ {res.name} is on Awaaz</h3><p>You can report a problem by voice right now, with no login.</p><div className="row center"><Link className="btn primary" href="/report">Report a problem</Link><Link className="btn" href="/pulse">See Ward Pulse</Link></div></div>}
        {res && !res.onboarded && <div className="card verdictcard"><h3>{res.name} is not on Awaaz yet</h3>
          {res.petition && <p className="muted">{res.petition.signatures} neighbour(s) have already signed a petition.</p>}
          {step === "" && <button className="btn primary big-cta" onClick={() => setStep("who")}>I’m interested in onboarding Awaaz in my area</button>}
          {step === "who" && <div className="who"><p><b>Which are you?</b></p>
            <button className="whocard" onClick={petition} disabled={busy}><CitizenIcon /><b>I’m a citizen</b><small>{res.petition ? "Join the petition for my area" : "Start a petition for my area"}</small></button>
            <button className="whocard" onClick={() => setStep("official")}><CityIcon /><b>I’m a municipal official</b><small>Book a free demo and get the case-study pack</small></button>
          </div>}
          {step === "official" && <LeadForm area={res.name} />}
        </div>}
      </div>
    </section>
  );
}
