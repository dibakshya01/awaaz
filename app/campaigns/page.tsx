"use client";
import { useEffect, useState } from "react";
import Recorder from "@/components/Recorder";
import { useLang } from "@/components/Shell";
import { api, playFrom } from "@/lib/client";
import { t } from "@/lib/i18n";
import { WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Campaigns() {
  const { lang } = useLang();
  const [list, setList] = useState<any[] | null>(null), [open, setOpen] = useState(""), [audio, setAudio] = useState<Blob | null>(null);
  const [ward, setWard] = useState(WARDS[0]), [busy, setBusy] = useState(false), [got, setGot] = useState<Record<string, any>>({}), [err, setErr] = useState("");
  useEffect(() => { api<any>("/api/campaigns").then((r) => setList(r.campaigns.filter((c: any) => c.status === "live"))).catch((e) => setErr(e.message)); }, []);
  const send = async (id: string) => {
    if (!audio) return; setBusy(true); setErr("");
    const f = new FormData(); f.set("audio", audio, "answer.wav"); f.set("ward", ward);
    try { const r = await api<any>(`/api/campaigns/${id}/respond`, { method: "POST", body: f }); setGot((g) => ({ ...g, [id]: r })); setOpen(""); setAudio(null); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  return (<div className="narrow">
    <h2>{t("campaigns", lang)}</h2>
    {err && <p className="err">{err}</p>}
    {!list ? <p className="muted">Loading…</p> : !list.length && <p className="muted">No questions right now.</p>}
    {list?.map((c) => <div key={c.id} className="card result">
      <small className="muted">{c.title} · {c.ward} · {c.responseCount} voice(s)</small>
      <p className="big">{c.questions[lang]}</p>
      <div className="row"><button className="chip" onClick={() => playFrom(`/api/campaigns/${c.id}/speech?lang=${lang}`).catch((e) => setErr(e.message))}>▶ {t("listen", lang)}</button>
        <button className="btn primary" onClick={() => { setOpen(open === c.id ? "" : c.id); setAudio(null); }}>{t("answer", lang)}</button></div>
      {open === c.id && <div className="form"><Recorder onAudio={setAudio} max={30} />
        <label className="field">{t("ward", lang)}<select value={ward} onChange={(e) => setWard(e.target.value)}>{WARDS.map((w) => <option key={w}>{w}</option>)}</select></label>
        <button className="btn primary wide" disabled={!audio || busy} onClick={() => send(c.id)}>{busy ? "…" : "Send my voice"}</button></div>}
      {got[c.id] && <div className="update"><p>✓ Heard: {got[c.id].summary}</p><p className="muted small">stance: {got[c.id].stance}</p></div>}
    </div>)}
  </div>);
}
