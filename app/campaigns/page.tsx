"use client";
import PoweredBy from "@/components/PoweredBy";
import Glyph, { type GlyphName } from "@/components/Glyph";
import { useEffect, useState } from "react";
import AgentCard from "@/components/AgentCard";
import Recorder from "@/components/Recorder";
import { useLang } from "@/components/Shell";
import { api, playFrom } from "@/lib/client";
import { t } from "@/lib/i18n";
import { WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ICONS: [RegExp, GlyphName][] = [[/market|vendor/i, "bag"], [/flood|drain|water ?log|rain|monsoon/i, "rain"], [/school|child/i, "school"], [/waste|garbage|segreg/i, "recycle"], [/light|dark|night|safe/i, "bulb"], [/park|tree|green|play/i, "tree"], [/bus|traffic|park(ing)?|road/i, "bus"], [/water|tap/i, "tap"]];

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
    <h2 className="hgem">{t("campaigns", lang)}<PoweredBy small /></h2>
    <AgentCard who="asks">Pick a question below and answer in your own words, or let me read them to you. The city sees themes, not your name.</AgentCard>
    {err && <p className="err">{err}</p>}
    {!list ? <div className="skel" role="status" aria-label="Loading" /> : !list.length && <p className="muted">No questions right now.</p>}
    <div className="asks">{list?.map((c, i) => <div key={c.id} className={`card ask ${open === c.id ? "open" : ""}`} style={{ ["--i" as string]: i }}>
      <span className="askicon" aria-hidden="true"><Glyph name={ICONS.find(([re]) => re.test(`${c.title} ${c.questions.en}`))?.[1] ?? "speech"} /></span>
      <span className="askmeta"><b>{c.title}</b><span><Glyph name="pin" />{c.ward}</span><span><Glyph name="speech" />{c.responseCount} {c.responseCount === 1 ? "voice" : "voices"}</span></span>
      <p className="big">{c.questions[lang]}</p>
      <div className="row"><button className="chip" onClick={() => playFrom(`/api/campaigns/${c.id}/speech?lang=${lang}`).catch((e) => setErr(e.message))}><Glyph name="volume" /> {t("listen", lang)}</button>
        <button className="btn primary" onClick={() => { setOpen(open === c.id ? "" : c.id); setAudio(null); }}>{t("answer", lang)}</button></div>
      {open === c.id && <div className="form"><p className="muted small">Not sure what to say? For example: “Move it, but give the vendors a place nearby.”</p><Recorder onAudio={(b) => { setAudio(b); setErr(""); }} onStart={() => setErr("")} max={30}
          side={<div className="reccol"><button type="button" className={`plane ${audio ? "ready" : ""}`} disabled={!audio || busy} onClick={() => send(c.id)} aria-label="Send my voice">{busy ? <span className="spin" /> : <svg viewBox="0 0 24 24"><path d="M3.4 20.6 21.6 12 3.4 3.4 3 10l11 2-11 2Z" /></svg>}</button><span className="reclabel">Send</span></div>} />
        <label className="field">{t("ward", lang)}<select value={ward} onChange={(e) => setWard(e.target.value)}>{WARDS.map((w) => <option key={w}>{w}</option>)}</select></label>
        </div>}
      {got[c.id] && <div className="heardback"><Glyph name="check" /><div><b>Heard and counted</b><p>{got[c.id].summary}</p><span className={`live ${got[c.id].stance}`}>{got[c.id].stance}</span></div></div>}
    </div>)}</div>
  </div>);
}
