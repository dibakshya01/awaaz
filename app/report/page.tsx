"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Recorder from "@/components/Recorder";
import { useLang } from "@/components/Shell";
import { citizenId, ms, playFrom, shrinkImage } from "@/lib/client";
import { t } from "@/lib/i18n";
import { label, WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Report() {
  const { lang } = useLang();
  const [audio, setAudio] = useState<Blob | null>(null), [photo, setPhoto] = useState<Blob | null>(null), [preview, setPreview] = useState("");
  const [emailsYou, setEmailsYou] = useState(false);
  useEffect(() => { fetch("/api/auth").then((r) => r.json()).then((a) => setEmailsYou(!!a.emailsYou)).catch(() => {}); }, []);
  const [severity, setSeverity] = useState(3), [ward, setWard] = useState(""), [email, setEmail] = useState(""), [note, setNote] = useState("");
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [round, setRound] = useState(0);
  const [u, setU] = useState<any>(null), [tk, setTk] = useState<any>(null), [steps, setSteps] = useState<any[]>([]), [done, setDone] = useState<any>(null);
  const out = useRef<HTMLDivElement>(null);
  useEffect(() => { if (u) out.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [u]);

  const send = async () => {
    setErr(""); setU(null); setTk(null); setSteps([]); setDone(null); setBusy(true);
    try {
      const f = new FormData();
      if (audio) f.set("audio", audio, "voice.wav");
      if (photo) f.set("image", photo, "photo.jpg");
      Object.entries({ severity: String(severity), ward, email, note, language: lang }).forEach(([k, v]) => f.set(k, v));
      if (geo) { f.set("lat", String(geo.lat)); f.set("lng", String(geo.lng)); }
      const res = await fetch("/api/grievance", { method: "POST", body: f, headers: { "x-citizen-id": citizenId() } });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || "Could not send");
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = "", finished = false;
      for (;;) {
        const { value, done: end } = await reader.read();
        buf += dec.decode(value, { stream: !end });
        const parts = buf.split("\n"); buf = parts.pop() || "";
        for (const line of parts.filter(Boolean)) {
          const e = JSON.parse(line);
          if (e.event === "understood") setU(e);
          if (e.event === "ticket") setTk(e);
          if (e.event === "agent") setSteps((s) => [...s, e.step]);
          if (e.event === "done") { setDone(e); finished = true; setNote(""); setAudio(null); setPhoto(null); setPreview(""); setRound((n) => n + 1); }
          if (e.event === "error") throw new Error(e.message);
        }
        if (end) break;
      }
      if (!finished) throw new Error("The connection dropped. Check Ward Pulse before sending again.");
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const c = u?.classification;
  return (<div className="narrow">
    <h2>{t("report", lang)}</h2>
    <div className="card form">
      <Recorder key={round} onAudio={setAudio} />
      <label className="field">{t("note", lang)}<textarea rows={2} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <label className="field photo">{t("photo", lang)}
        <input type="file" accept="image/*" capture="environment" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const b = await shrinkImage(f); setPhoto(b); setPreview(URL.createObjectURL(b)); setErr(""); } catch (x) { setErr((x as Error).message); } }} />
        {preview && <img src={preview} alt="" />}
      </label>
      <fieldset className="field"><legend>{t("severity", lang)}</legend>
        <div className="sev">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className={severity === n ? `on s${n}` : ""} aria-pressed={severity === n} onClick={() => setSeverity(n)}>{n}</button>)}</div>
        <div className="between muted small"><span>{t("sev1", lang)}</span><span>{t("sev5", lang)}</span></div>
      </fieldset>
      <div className="two">
        <label className="field">{t("ward", lang)}<select value={ward} onChange={(e) => setWard(e.target.value)}><option value="">Hear it from my voice</option>{WARDS.map((w) => <option key={w}>{w}</option>)}</select></label>
        <label className="field">{t("email", lang)}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /><span className="muted small">{emailsYou ? "Reviewer access: updates for this report are emailed to this address." : "Pilot: email reaches approved test inboxes; everyone sees updates here."}</span></label>
      </div>
      <button type="button" className="chip" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setGeo({ lat: p.coords.latitude, lng: p.coords.longitude }), () => setErr("Location not shared. The ward is enough."))}>{geo ? `📍 ${geo.lat.toFixed(4)}, ${geo.lng.toFixed(4)}` : "📍 Add location"}</button>
      <p className="muted small">{t("consent", lang)}</p>
      <button className="btn primary wide" disabled={busy || (!audio && !note.trim())} onClick={send}>{busy ? "Working…" : t("send", lang)}</button>
      {err && <p className="err">{err}</p>}
    </div>
    <div ref={out}>
      {u && <div className="card result"><h3>Understood</h3>
        <p className="big">{label(c.type)} · {label(c.subCategory)}</p>
        {c.transcript && <blockquote>{c.transcript}</blockquote>}
        <p>{c.citizenSummary}</p>
        {c.photoObservation && <p className="muted">📷 {c.photoObservation}</p>}
        <div className="pills"><span>{c.language.toUpperCase()}</span><span>{c.sentiment}</span>{c.hazard && <span className="bad">hazard</span>}<span>{u.redactions} item(s) redacted</span><span>screen: {u.guard.screening}</span></div>
        <p className="muted small">Classified in {ms(u.ms.classified)} · model {ms(u.ms.model)} · redaction {ms(u.ms.redaction)} · end to end {ms(u.ms.endToEnd)}</p>
      </div>}
      {tk && <div className="card result"><h3>Ticket {tk.ticketId}</h3><p>Priority <b>{tk.priorityScore}</b> = severity {severity} × ln(1 + {tk.frequency})</p></div>}
      {(steps.length > 0 || (busy && tk)) && <div className="card result"><h3>Routing agent</h3><ul className="steps">{steps.map((s, i) => <li key={i}><code>{s.tool}</code> {s.result}</li>)}{busy && <li className="muted">thinking…</li>}</ul></div>}
      {done && <div className="card result ok"><h3>{done.ticket.department}</h3><p className="big">{done.acknowledgement}</p>
        <div className="row"><button className="btn primary" onClick={() => playFrom(`/api/ticket/${done.ticket.id}/speech?i=${done.ticket.updates.length - 1}`).catch((e) => setErr(e.message))}>▶ {t("listen", lang)}</button><Link className="btn" href="/pulse">{t("mine", lang)}</Link></div>
      </div>}
    </div>
  </div>);
}
