"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import AgentCard from "@/components/AgentCard";
import { Citizen } from "@/components/Avatar";
import Feed from "@/components/Feed";
import Glyph, { type GlyphName } from "@/components/Glyph";
import { useLang } from "@/components/Shell";
import { ago, api, playFrom, shrinkImage } from "@/lib/client";
import { t } from "@/lib/i18n";
import { STATE_LABEL } from "@/lib/lifecycle";
import { label, WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const FLOW = ["New", "Routed", "InProgress", "Resolved", "Closed"] as const;
const KIND: Record<string, GlyphName> = { road: "pothole", water: "drop", streetlight: "bulb", garbage: "trash", drainage: "rain", encroachment: "alert", other: "pin" };
const SEV = ["", "Minor", "Low", "Moderate", "Serious", "Danger"];
function Bars({ rows, pick, active, icon }: { rows: { name: string; open: number }[]; pick?: (n: string) => void; active?: string; icon?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.open));
  return <ul className="hbars">{rows.map((r) => { const body = <>{icon && <i className="hico"><Glyph name={KIND[r.name] || "pin"} /></i>}<span className="hname">{label(r.name)}</span><span className="htrack"><i style={{ width: `${Math.max(4, (r.open / max) * 100)}%` }} /></span><b>{r.open}</b></>;
    return <li key={r.name}>{pick ? <button type="button" className={active === r.name ? "on" : ""} aria-pressed={active === r.name} onClick={() => pick(active === r.name ? "" : r.name)}>{body}</button> : <div>{body}</div>}</li>; })}</ul>;
}
export default function Pulse() {
  const { lang } = useLang();
  const [ward, setWard] = useState(""), [d, setD] = useState<any>(null), [err, setErr] = useState(""), [note, setNote] = useState("");
  const [view, setView] = useState<"list" | "feed">("list"), [issue, setIssue] = useState("");
  useEffect(() => { const q = new URLSearchParams(location.search); if (q.get("view") === "feed") setView("feed"); setIssue(q.get("issue") || ""); }, []);
  const pick = (v: "list" | "feed") => { setView(v); history.replaceState(null, "", v === "feed" ? "/pulse?view=feed" : "/pulse"); };
  const turn = useRef(0);
  const load = useCallback(() => { const mine = ++turn.current; return api<any>(`/api/dashboard/citizen?n=${view === "feed" ? 30 : 10}${view === "feed" && issue ? `&issue=${encodeURIComponent(issue)}` : ""}${ward ? `&ward=${encodeURIComponent(ward)}` : ""}`).then((x) => { if (mine === turn.current) setD(x); }).catch((e) => setErr(e.message)); }, [ward, view, issue]);
  useEffect(() => { load(); const i = setInterval(() => document.visibilityState === "visible" && load(), 8000); return () => clearInterval(i); }, [load]);
  /** Add a photo or the exact place to a report already sent. */
  const attach = (id: string, f: FormData, ok: string) => { setErr(""); setNote(""); api(`/api/ticket/${id}/attach`, { method: "POST", body: f }).then(() => { setNote(ok); load(); }).catch((e) => setErr(e.message)); };
  const addPhoto = (id: string) => { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = async () => { const file = i.files?.[0]; if (!file) return; try { const f = new FormData(); f.set("image", await shrinkImage(file), "photo.jpg"); attach(id, f, `Photo added to ${id}. The department can see it now.`); } catch (e) { setErr((e as Error).message); } }; i.click(); };
  const addPlace = (id: string) => { if (!navigator.geolocation) return setErr("This browser cannot share a location."); setNote("Finding you…"); navigator.geolocation.getCurrentPosition((p) => { const f = new FormData(); f.set("lat", String(p.coords.latitude)); f.set("lng", String(p.coords.longitude)); attach(id, f, `Exact location added to ${id}.`); }, () => { setNote(""); setErr("Location was not shared."); }, { enableHighAccuracy: true, timeout: 10_000 }); };
  const act = (path: string, body?: object) => { setErr(""); api(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) }).then(load).catch((e) => setErr(e.message)); };
  return (<div className="narrow">
    <div className="between"><h2>{t("pulse", lang)}</h2><div className="row"><div className="seg" role="group" aria-label="How to look at the issues"><button type="button" aria-pressed={view === "list"} onClick={() => pick("list")}><Glyph name="chart" />Overview</button><button type="button" aria-pressed={view === "feed"} onClick={() => pick("feed")}><Glyph name="reel" />Feed</button></div><select aria-label="Show issues for one ward" value={ward} onChange={(e) => setWard(e.target.value)}><option value="">All wards</option>{WARDS.map((w) => <option key={w}>{w}</option>)}</select></div></div>
    {err && <p className="err" role="alert">{err}</p>}
    {note && <p className="okline" role="status">{note}</p>}
    {view === "feed" ? (!d ? <div className="skel" role="status" aria-label="Loading" /> : <Feed items={d.top} start={d.linked || issue} onSupport={(id) => act(`/api/ticket/${id}/support`)} />) : <>
    <AgentCard who="pulse">Ask what your ward is saying, or tap “Me too” below: every one counts another person and lifts the issue.</AgentCard>
    {!d ? <div className="skel" role="status" aria-label="Loading" /> : <>
      <div className="stats"><div className="card kpi"><i className="kico"><Glyph name="speech" /></i><b>{d.totals.total}</b><span>Voices heard</span></div><div className="card kpi"><i className="kico"><Glyph name="inbox" /></i><b>{d.totals.open}</b><span>Open now</span></div><div className="card kpi"><i className="kico"><Glyph name="check" /></i><b>{d.totals.resolved}</b><span>Closed</span></div></div>
      {d.breakdown && d.totals.open > 0 && <div className="card pwhere">
        <div><h4>Where people are speaking up</h4><p className="muted small">Open reports by ward. Tap a ward to see only its issues.</p><Bars rows={d.breakdown.wards} pick={setWard} active={ward} /></div>
        <div><h4>What they are reporting</h4><p className="muted small">Open reports by kind, across the city.</p><Bars rows={d.breakdown.types} icon /></div>
      </div>}
      <h3>{t("mine", lang)}</h3>
      {!d.mine.length && <div className="card empty"><p>You have not reported anything from this device yet.</p><Link className="btn primary" href="/report">{t("report", lang)} →</Link></div>}
      {d.mine.map((m: any) => <div key={m.id} className="card result">
        <div className="between"><span className="reporter"><Citizen id={m.id} /><b>{m.id} · {label(m.subCategory)}</b></span><span className={`state ${m.status}`}>{STATE_LABEL[m.status as keyof typeof STATE_LABEL]}</span></div>
        <p>{m.citizenSummary}</p>
        <div className="progress">{FLOW.map((f, i) => <i key={f} className={i <= FLOW.indexOf(m.status) ? "on" : ""} title={f} />)}</div>
        <p className="muted small">{m.department} · {m.ward} · {ago(m.createdAt)}{m.supporterCount ? ` · ${m.supporterCount} neighbour(s) agree` : ""}</p>
        {m.status !== "Closed" && <div className="addrow">
          {m.hasPhoto ? <span className="urgentpill ok"><Glyph name="check" />Photo attached</span> : <button type="button" className="chip" onClick={() => addPhoto(m.id)}><Glyph name="camera" /> Add a photo</button>}
          {m.hasLocation ? <span className="urgentpill ok"><Glyph name="check" />Location pinned</span> : <button type="button" className="chip" onClick={() => addPlace(m.id)}><Glyph name="pin" /> Add exact location</button>}
        </div>}
        {m.updates.map((u: any, i: number) => <div key={i} className="update"><p>{u.message}</p><div className="row"><button className="chip" onClick={() => playFrom(`/api/ticket/${m.id}/speech?i=${i}`).catch((e) => setErr(e.message))}>▶ {t("listen", lang)}</button><span className="muted small">{u.channel === "email" ? `Email ${u.delivery}` : "On screen"} · {ago(u.at)}</span></div></div>)}
        {m.status === "Resolved" && <div className="confirm"><b>{t("closedQ", lang)}</b>{m.verification ? <span className="muted small">Gemini photo check: {m.verification.replace("_", " ")}</span> : <span className="muted small">Closed without a photo as proof</span>}
          <span className="muted small">{Math.max(1, Math.ceil((Date.parse(m.objectUntil) - Date.now()) / 3600_000))} {t("hoursLeft", lang)}</span>
          <form className="row" onSubmit={(e) => { e.preventDefault(); act(`/api/ticket/${m.id}/object`, { reason: new FormData(e.currentTarget).get("reason") }); }}><input name="reason" maxLength={300} placeholder={t("whyNot", lang)} aria-label={t("whyNot", lang)} /><button className="btn">{t("object", lang)}</button></form></div>}
      </div>)}
      <div className="between ptop"><h3>{t("top", lang)}</h3>{d.top.some((x: any) => x.seed || x.synthetic) && <span className="muted small">Includes sample data</span>}</div>
      {d.top.map((x: any, i: number) => <div key={x.id} className={`card issue pissue${x.emergency ? " urgent" : ""}`}><span className="rankno">{i + 1}</span><i className={`kind s${x.severity}`}><Glyph name={KIND[x.type] || "pin"} /></i>
        <div className="grow"><div className="phead"><b>{label(x.subCategory)}</b><span className="ptag"><Glyph name="pin" />{x.ward}</span><span className={`state ${x.status}`}>{STATE_LABEL[x.status as keyof typeof STATE_LABEL]}</span></div><p>{x.summary}</p>
          <div className="pmeta"><span className={`sevm s${x.severity}`} title={`Severity ${x.severity} of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= x.severity ? "on" : ""} />)}<em>{SEV[x.severity] || "Severity"}</em></span><span className="vcount"><Glyph name="speech" />{x.frequency} {x.frequency === 1 ? "voice" : "voices"}</span>{x.department && <span className="pdept"><Glyph name="building" />{x.department}</span>}</div></div>
        {!x.mine && <button className="chip" disabled={x.supported} onClick={() => act(`/api/ticket/${x.id}/support`)}><Glyph name={x.supported ? "check" : "users"} />{t("meToo", lang)}</button>}
      </div>)}
      {!d.top.length && <p className="muted">No open issues here.</p>}
      {d.top.length > 0 && <button type="button" className="btn wide" onClick={() => { pick("feed"); window.scrollTo(0, 0); }}><Glyph name="reel" /> Swipe through these one by one</button>}
    </>}</>}
  </div>);
}
