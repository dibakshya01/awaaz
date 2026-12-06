"use client";
import PoweredBy from "@/components/PoweredBy";
import Glyph, { type GlyphName } from "@/components/Glyph";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AgentCard from "@/components/AgentCard";
import { Persona } from "@/components/Avatar";
import Guide from "@/components/Guide";
import Recorder from "@/components/Recorder";
import { useLang } from "@/components/Shell";
import { citizenId, joinWav, ms, playClip, playFrom, shrinkImage, unlockAudio } from "@/lib/client";
import { calendarLink, mapEmbed, mapLink, mapQuery, wardFor } from "@/lib/geo";
import { cachedFix, locate as getFix, permission } from "@/lib/location";
import { t } from "@/lib/i18n";
import { photoGps, videoFrame } from "@/lib/media";
import { PROMPTS, LANG_INDEX, type PromptKey } from "@/lib/prompts";
import { label, WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SAMPLES = [
  ["drop", "Waterlogging", "Rain water has been logged in front of the market for two days and people cannot cross.", "Behala", "drainage"],
  ["pothole", "Pothole", "There is a deep pothole right outside the bus stop and two bikes skidded today.", "Gariahat", "road"],
  ["bulb", "Streetlight", "The streetlight near the park gate has been off for three nights and it is very dark.", "Park Street", "streetlight"],
  ["trash", "Garbage", "Garbage has not been collected at the corner of our lane for four days and it smells.", "Tollygunge", "garbage"],
  ["alert", "Open manhole", "A manhole is open next to the school gate and children walk past it.", "Salt Lake", "manhole"],
  ["tap", "No water", "There has been no water supply in our building since yesterday morning.", "Dum Dum", "tap"],
];

const NEW_CLIPS = ["where", "located", "sending", "quiet"];
const LANG_NAME: Record<string, string> = { en: "English", hi: "Hindi", bn: "Bengali", ta: "Tamil", mr: "Marathi" };
export default function Report() {
  const { lang } = useLang();
  const [heldAudio, setAudio] = useState<Blob | null>(null), [photo, setPhoto] = useState<Blob | null>(null), [preview, setPreview] = useState(""), [fromVideo, setFromVideo] = useState(false), [sharePhoto, setSharePhoto] = useState(false);
  const [emailsYou, setEmailsYou] = useState(false), [voice, setVoice] = useState(true);
  useEffect(() => { fetch("/api/auth").then((r) => r.json()).then((a) => setEmailsYou(!!a.emailsYou)).catch(() => {}); setVoice(localStorage.getItem("awaaz_voice") !== "off"); }, []);
  const [severity, setSeverity] = useState(3), [ward, setWard] = useState(""), [email, setEmail] = useState(""), [note, setNote] = useState("");
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null), [geoNote, setGeoNote] = useState(""), [locating, setLocating] = useState(false), [locState, setLocState] = useState<"finding" | "found" | "denied" | "off">("finding");
  const wardTouched = useRef(false), locWait = useRef<Promise<unknown> | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [round, setRound] = useState(0);
  const [need, setNeed] = useState<{ need: "ward" | "details" | "question"; heard: string } | null>(null), [hint, setHint] = useState<PromptKey | null>(null), [sample, setSample] = useState("");
  const [u, setU] = useState<any>(null), [tk, setTk] = useState<any>(null), [steps, setSteps] = useState<any[]>([]), [done, setDone] = useState<any>(null);
  const out = useRef<HTMLDivElement>(null), photoInput = useRef<HTMLInputElement>(null), camInput = useRef<HTMLInputElement>(null), vidInput = useRef<HTMLInputElement>(null), top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (u) out.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [u]);

  /** What has been said so far in this report. A follow-up answer is sent together with it, so Asha keeps the thread. */
  const turns = useRef<Blob[]>([]), asking = useRef(0), [replying, setReplying] = useState(false), [listen, setListen] = useState(0);
  const say = (k: PromptKey, after?: () => void) => { setHint(k); if (voice) playClip(`/prompts/${k}-${lang}.${NEW_CLIPS.includes(k) ? "wav" : "mp3"}`, after); else after?.(); };
  /** The guided run after a spoken report: Asha asks for a photo, then the place, then sends it herself. */
  const [flow, setFlow] = useState<"" | "photo" | "where" | "sending">(""), [sendLine, setSendLine] = useState<PromptKey>("sending");
  const latest = useRef<any>({});
  const finish = (k: "located" | "sending", o: { ward?: string; geo?: { lat: number; lng: number } } = {}) => {
    setFlow("sending"); setSendLine(k);
    let once = false; const go = () => { if (once) return; once = true; send(o); };
    say(k, go); setTimeout(go, 8000);
  };
  const goWhere = async () => { if (!latest.current.geo && locWait.current) await Promise.race([locWait.current, new Promise((r) => setTimeout(r, 4000))]); const v = latest.current; if (v.geo || v.ward) finish(v.geo ? "located" : "sending"); else { setFlow("where"); say("where"); } };
  /** Anything the person changes makes the last complaint about it stale. */
  const fresh = () => { setErr(""); setNeed(null); setHint(null); };

  const send = async (override: { ward?: string; audio?: Blob; geo?: { lat: number; lng: number } } = {}) => {
    // The position is found automatically; give it a moment to arrive before the report goes.
    if (!latest.current.geo && locWait.current) await Promise.race([locWait.current, new Promise((r) => setTimeout(r, 4000))]);
    const { photo, sharePhoto, severity, email, note } = latest.current, ward = override.ward ?? latest.current.ward, geo = override.geo ?? latest.current.geo;
    const audio = override.audio ?? latest.current.audio;
    if (busy || (!audio && !note.trim())) return;
    unlockAudio();
    fresh(); setU(null); setTk(null); setSteps([]); setDone(null); setBusy(true);
    try {
      const f = new FormData();
      if (audio) f.set("audio", audio, "voice.wav");
      if (photo) { f.set("image", photo, "photo.jpg"); if (sharePhoto) f.set("sharePhoto", "yes"); }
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
          if (e.event === "needs") { finished = true; setNeed(e);
            // Asha asks, then listens: the answer is recorded straight away and joined to what was already said.
            const ask = e.need !== "question" && turns.current.length < 3;
            if (ask) { turns.current = audio ? [audio] : []; setReplying(true); }
            const id = ++asking.current; const open = () => { if (!ask || asking.current !== id) return; asking.current++; setListen((n) => n + 1); };
            say(e.need, open); if (ask) setTimeout(open, 9000);
            top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }
          if (e.event === "done") { setDone(e); finished = true; setNote(""); setAudio(null); setPhoto(null); setPreview(""); setSample(""); setRound((n) => n + 1); turns.current = []; setReplying(false); setFlow("");
            if (voice) playFrom(`/api/ticket/${e.ticket.id}/speech?i=${e.ticket.updates.length - 1}`).catch(() => {}); }
          if (e.event === "error") throw new Error(e.message);
        }
        if (end) break;
      }
      if (!finished) throw new Error("The connection dropped. Check Ward Pulse before sending again.");
    } catch (e) { setFlow(""); setErr((e as Error).message); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    setBusy(false);
  };

  const pickWard = (w: string) => { wardTouched.current = true; setWard(w); if (flow === "where") finish("sending", { ward: w }); else send({ ward: w }); };
  const useSample = (s: string[]) => { fresh(); setFlow(""); turns.current = []; setReplying(false); setAudio(null); setRound((n) => n + 1); setNote(s[2]); setWard(s[3]); setSample(s[1]); };
  const addMedia = async (file: File) => {
    fresh();
    try {
      const video = file.type.startsWith("video/");
      const where = video ? null : await photoGps(file);
      const b = await shrinkImage(video ? new File([await videoFrame(file)], "frame.jpg", { type: "image/jpeg" }) : file);
      setPhoto(b); setPreview(URL.createObjectURL(b)); setFromVideo(video); latest.current.photo = b;
      if (where) place(where, "from the photo", true);
      if (flow === "photo") goWhere();
    } catch (x) { setErr((x as Error).message); }
  };
  const samplePhoto = async () => addMedia(new File([await (await fetch("/samples/pothole-before.jpg")).blob()], "sample.jpg", { type: "image/jpeg" }));
  function place(at: { lat: number; lng: number }, how: string, quiet = false) {
    setGeo(at); latest.current.geo = at;
    const w = wardFor(at.lat, at.lng), chosen = wardTouched.current ? latest.current.ward : w.ward;
    if (!wardTouched.current) { setWard(w.ward); latest.current.ward = w.ward; }
    if (!quiet && flow === "where") finish("located", { geo: at, ward: chosen });
    setGeoNote(w.inside ? `Location found ${how}. Ward: ${w.ward}. Only the department sees the exact spot.` : `Location found ${how}. The pilot's sample wards are in Kolkata, so this goes under the closest one, ${w.ward}. Only the department sees the exact spot.`);
  }
  /** Finds the person automatically. The browser asks for permission once; only a refusal leads to a nudge. */
  const autoLocate = async () => {
    setLocating(true); setLocState("finding"); setGeoNote("");
    const perm = await permission();
    if (perm === "unsupported") { setLocState("off"); setLocating(false); setGeoNote("This browser cannot share a location, so please pick the ward."); return; }
    if (perm === "denied") { setLocState("denied"); setLocating(false); return; }
    const run = getFix().then((f) => { place(f, "automatically", true); setLocState("found"); })
      .catch((e: { code?: number }) => { if (e?.code === 1) setLocState("denied"); else { setLocState("off"); setGeoNote("Could not find you just now. Pick the ward below, or try again."); } })
      .finally(() => setLocating(false));
    locWait.current = run; await run;
  };
  const locate = () => { fresh(); autoLocate(); };
  useEffect(() => { const c = cachedFix(); if (c) { place(c, "automatically", true); setLocState("found"); } else autoLocate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const audio = heldAudio, ready = !!audio || !!note.trim();
  latest.current = { ...latest.current, audio, photo, sharePhoto, severity, email, note, ward, geo };
  /** A spoken answer to Asha: join it to the earlier turns and send at once, with no extra tap. */
  const heard = async (b: Blob | null) => {
    if (b && replying) { const all = turns.current.length ? await joinWav([...turns.current, b]) : b; setAudio(all); send({ audio: all }); return; }
    setAudio(b); if (!b) return;
    latest.current.audio = b;
    if (photo) goWhere(); else { setFlow("photo"); say("photo"); }
  };
  const c = u?.classification;
  const line = (k: PromptKey) => PROMPTS[k][LANG_INDEX[lang]];

  return (<div className="narrow" ref={top}>
    <div className="between"><h2 className="hgem">{t("report", lang)}<PoweredBy small /></h2>
      <button type="button" className="chip" aria-pressed={voice} onClick={() => { const v = !voice; setVoice(v); localStorage.setItem("awaaz_voice", v ? "on" : "off"); }}><Glyph name={voice ? "volume" : "mute"} /> Voice guide</button></div>

    <div className="samples"><span className="muted small">Or try a sample (pictures are AI illustrations):</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div>{SAMPLES.map((s) => <button type="button" key={s[1]} className={`scard ${sample === s[1] ? "on" : ""}`} aria-pressed={sample === s[1]} onClick={() => useSample(s)}><img src={`/scenes/${s[4]}-s.webp`} width={320} height={320} alt="" loading="lazy" /><span><Glyph name={s[0] as GlyphName} />{s[1]}</span></button>)}</div></div>

    <details className="talkit"><summary>Rather have a conversation? Talk it through with Asha</summary><AgentCard who="report">I will ask what, where and how serious, read it back, and file it.</AgentCard></details>

    <div className="card form rp2">
      <div className="rpcol">
      <Recorder key={round} stage={done ? 4 : busy ? (u ? 2 : 1) : -1} onStart={() => { asking.current++; setFlow(""); fresh(); if (sample) { setNote(""); setWard(""); setSample(""); } }} onAudio={heard} listen={listen} reply={replying && !busy} onQuiet={() => say("quiet")}
        side={<div className="reccol"><button type="button" className={`plane ${ready ? "ready" : ""}`} disabled={busy || !ready} onClick={() => send()} aria-label={t("send", lang)}>
          {busy ? <span className="spin" /> : <svg viewBox="0 0 24 24"><path d="M3.4 20.6 21.6 12 3.4 3.4 3 10l11 2-11 2Z" /></svg>}</button><span className="reclabel">{busy ? "Working…" : t("send", lang)}</span></div>} />

      <div className="assistant" role="status" aria-live="polite">
        <Persona who="report" size={52} />
        <div><b>Asha</b>
          {done && !audio && !note.trim() && !flow ? <p>Sent. Your ticket is {done.ticket.id}. You can add a photo or the exact location later under My reports.</p>
          : replying && !need && !busy && !err ? <p>Go on, I am listening. I remember what you said before.</p> : need ? <>
            <p>{line(need.need)}</p>
            {need.heard && <p className="muted small">I heard: “{need.heard.slice(0, 160)}”</p>}
            {need.need === "ward" && <div className="gchips">{WARDS.map((w) => <button type="button" key={w} className="chip" onClick={() => pickWard(w)}>{w}</button>)}<button type="button" className="chip" onClick={locate}><Glyph name="pin" /> Use my location</button></div>}
            {need.need === "question" && <div className="gchips"><Link className="btn primary sm" href="/talk" onClick={() => sessionStorage.setItem("awaaz_ask", need.heard.slice(0, 200))}>Ask it live →</Link></div>}
            {need.need === "details" && <div className="gchips">{SAMPLES.slice(0, 4).map((s) => <button type="button" key={s[1]} className="chip" onClick={() => useSample(s)}><Glyph name={s[0] as GlyphName} /> {s[1]}</button>)}</div>}
          </> : err ? <><p className="err">{err}</p><p className="muted small">Change anything, or record again, and this clears.</p></>
            : hint === "quiet" ? <p>{line("quiet")}</p>
            : flow === "sending" ? <p>{line(sendLine)}</p>
            : flow === "where" ? <><p>{line("where")}</p>{geoNote && <p className="muted small">{geoNote}</p>}<div className="gchips"><button type="button" className="chip on" disabled={locating} onClick={locate}><Glyph name="pin" /> {locating ? "Finding you…" : "Use my location"}</button>{WARDS.map((w) => <button type="button" key={w} className="chip" onClick={() => pickWard(w)}>{w}</button>)}<button type="button" className="chip" onClick={() => finish("sending")}>Skip</button></div></>
            : audio && !photo ? <><p>{line("photo")}</p><div className="gchips"><button type="button" className="chip" onClick={() => photoInput.current?.click()}><Glyph name="camera" /> Add photo or video</button><button type="button" className="chip" onClick={samplePhoto}>Use a sample photo</button>{flow === "photo" && <button type="button" className="chip" onClick={goWhere}>Skip, no photo</button>}</div></>
            : ready ? <p>{sample ? `Sample “${sample}” filled in. Edit it if you like, then tap ${t("send", lang)}.` : `Ready. Tap ${t("send", lang)}.`}</p>
            : <><p>Hold the microphone button, say what is wrong and where, then let go. For example:</p><p className="muted small">“Water is logged in front of Behala market.” · “The streetlight on Park Street has been off for three nights.”</p></>}
        </div>
      </div>

      <label className="field">{t("note", lang)}<textarea rows={2} maxLength={600} value={note} placeholder="Waterlogging, pothole, broken light, garbage…" onChange={(e) => { fresh(); setNote(e.target.value); }} /></label>
      </div>
      <div className="rpcol">
      <div className="field photo"><span>{lang === "en" ? "Add a photo or video" : t("photo", lang)}</span>
        {[[photoInput, "image/*,video/*", undefined, t("photo", lang)], [camInput, "image/*", "environment", "Take a photo with the camera"], [vidInput, "video/*", "environment", "Record a video with the camera"]].map(([ref, accept, capture, name]) => <input key={name as string} ref={ref as React.RefObject<HTMLInputElement>} className="sr-file" hidden type="file" accept={accept as string} capture={capture as "environment" | undefined} aria-label={name as string} tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; if (f) addMedia(f); e.target.value = ""; }} />)}
        {preview ? <figure className="shot"><img src={preview} alt="The picture that will be sent with your report" /><figcaption><span className="urgentpill ok"><Glyph name="check" />{fromVideo ? "One frame from your video" : "Photo ready"}</span><button type="button" className="chip" onClick={() => { fresh(); setPhoto(null); setPreview(""); setSharePhoto(false); }}>Remove</button></figcaption>
          <label className="sharepick"><input type="checkbox" checked={sharePhoto} onChange={(e) => setSharePhoto(e.target.checked)} /><span><b>Show this photo on the ward feed</b><small>Off: only the department sees it. On: neighbours see it with the issue, so check no face or number plate is in it.</small></span></label></figure>
          : <><div className="mediatray"><button type="button" onClick={() => camInput.current?.click()}><i><Glyph name="camera" /></i><b>Take a photo</b><small>Opens the camera</small></button><button type="button" onClick={() => vidInput.current?.click()}><i><Glyph name="video" /></i><b>Record a video</b><small>We keep one clear frame</small></button><button type="button" onClick={() => photoInput.current?.click()}><i><Glyph name="image" /></i><b>From gallery</b><small>Photo or video</small></button></div>
            <button type="button" className="chip" onClick={samplePhoto}>Use a sample photo</button></>}
      </div>
      <fieldset className="field"><legend>{t("severity", lang)}</legend>
        <div className="sev">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className={severity === n ? `on s${n}` : ""} aria-pressed={severity === n} onClick={() => setSeverity(n)}>{n}</button>)}</div>
        <div className="between muted small"><span>{t("sev1", lang)}</span><span>{t("sev5", lang)}</span></div>
      </fieldset>
      <div className="two">
        <label className="field">{t("ward", lang)}<select value={ward} onChange={(e) => { fresh(); wardTouched.current = true; setWard(e.target.value); latest.current.ward = e.target.value; }}><option value="">Hear it from my voice</option>{WARDS.map((w) => <option key={w}>{w}</option>)}</select></label>
        <label className="field">{t("email", lang)}<input type="email" value={email} onChange={(e) => { fresh(); setEmail(e.target.value); }} placeholder="you@example.com" /><span className="muted small">{emailsYou ? "Reviewer access: updates for this report are emailed to this address." : "Pilot: email reaches approved test inboxes; everyone sees updates here."}</span></label>
      </div>
      <div className="where">
        {locState === "finding" && <p className="locline" role="status"><i className="locspin" aria-hidden="true" />Finding your location automatically…</p>}
        {locState === "found" && geoNote && <p className="locline ok" role="status"><Glyph name="check" />{geoNote}</p>}
        {locState === "denied" && <p className="locline warn" role="alert"><Glyph name="pin" /><span>Location is switched off for this site. Allow it in your browser, using the lock icon beside the address, and the spot is tagged automatically.</span><button type="button" className="chip" onClick={locate}>Try again</button></p>}
        {locState === "off" && geoNote && <p className="locline warn" role="status"><span>{geoNote}</span><button type="button" className="chip" onClick={locate}>Try again</button></p>}
        {geo && <button type="button" className="chip" onClick={() => { setGeo(null); setGeoNote("Location removed. Only the ward will be sent."); }}>Remove location</button>}
        {(geo || ward) && <><iframe title="Map of the reported place" src={mapEmbed(mapQuery(geo ?? undefined, ward), geo ? 16 : 13)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /><a className="small" href={mapLink(mapQuery(geo ?? undefined, ward))} target="_blank" rel="noopener">Open in Google Maps ↗</a></>}
      </div>
      </div>
      <p className="muted small">{t("consent", lang)}</p>
      <button type="button" className="btn primary wide" disabled={busy || !ready} onClick={() => send()}>{busy ? "Working…" : t("send", lang)}</button>
    </div>
    <div ref={out} className="trace">
      {u && <div className="card result"><i className="tdot"><Glyph name="spark" /></i><span className="tstep">Understood</span>
        <p className="big">{label(c.subCategory)}<small>{label(c.type)}</small></p>
        {c.transcript && <blockquote>{c.transcript}</blockquote>}
        <p>{c.citizenSummary}</p>
        {c.photoObservation && <p className="tphoto"><Glyph name="camera" /><span>{c.photoObservation}</span></p>}
        <dl className="facts"><div><dt>Language</dt><dd>{LANG_NAME[c.language] || c.language.toUpperCase()}</dd></div><div><dt>Tone</dt><dd>{label(c.sentiment)}</dd></div><div className={c.hazard ? "bad" : ""}><dt>Hazard</dt><dd>{c.hazard ? "Yes, urgent" : "No"}</dd></div><div><dt>Personal details hidden</dt><dd>{u.redactions}</dd></div><div><dt>Safety screen</dt><dd>{label(String(u.guard.screening))}</dd></div></dl>
        <p className="timing"><span><b>{ms(u.ms.classified)}</b> to classify</span><span><b>{ms(u.ms.model)}</b> model</span><span><b>{ms(u.ms.redaction)}</b> redaction</span><span><b>{ms(u.ms.endToEnd)}</b> end to end</span></p>
      </div>}
      {tk && <div className="card result tticket"><i className="tdot"><Glyph name="inbox" /></i><span className="tstep">Ticket opened</span>
        <div className="between"><h3>Ticket {tk.ticketId}</h3><span className="pscore"><b>{tk.priorityScore}</b><small>Priority</small></span></div>
        <p className="muted small">Priority = severity {severity} × ln(1 + {tk.frequency} {tk.frequency === 1 ? "report" : "reports"} of this issue). More neighbours reporting lifts it.</p></div>}
      {(steps.length > 0 || (busy && tk)) && <div className="card result"><i className="tdot"><Glyph name="route" /></i><span className="tstep">Routing agent</span><ul className="steps">{steps.map((s, i) => <li key={i}><Glyph name="check" /><span><b>{label(s.tool).replace(/sla/i, "deadline")}</b>{s.result}</span></li>)}{busy && <li className="muted"><span className="spin" /><span>Thinking…</span></li>}</ul></div>}
      {done && <div className="card result ok"><i className="tdot"><Glyph name="check" /></i><span className="tstep">Sent to {done.ticket.department}</span><p className="big">{done.acknowledgement}</p>
        <div className="row"><button className="btn primary" onClick={() => playFrom(`/api/ticket/${done.ticket.id}/speech?i=${done.ticket.updates.length - 1}`).catch((e) => setErr(e.message))}><Glyph name="volume" /> {t("listen", lang)}</button><Link className="btn" href="/pulse">{t("mine", lang)}</Link></div>
        <div className="row"><a className="chip" target="_blank" rel="noopener" href={calendarLink(`Awaaz ${done.ticket.id}: fix due`, `${done.ticket.department}. ${done.acknowledgement}`, done.ticket.slaDueAt)}><Glyph name="calendar" /> Add deadline to Google Calendar</a>
          <a className="chip" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`I reported a civic problem on Awaaz (${done.ticket.id}). If it affects you too, tap "Me too": ${typeof location === "undefined" ? "" : location.origin}/pulse`)}`}>Share on WhatsApp</a></div>
      </div>}
    </div>
    {!done && !u && <Guide title="What happens next">Gemini listens, an agent picks the department and a deadline, and you hear the answer. You can follow it in Ward Pulse and object if it is closed without being fixed.</Guide>}
  </div>);
}
