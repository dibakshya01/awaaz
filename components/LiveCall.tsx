"use client";
import { useEffect, useRef, useState } from "react";
import { citizenId, ms, openMic } from "@/lib/client";
import Link from "next/link";
import { calendarLink, mapLink } from "@/lib/geo";
import { findCaller } from "@/lib/location";
import { PERSONAS, type PersonaKey } from "@/lib/personas";
import { Persona } from "./Avatar";
import Glyph, { type GlyphName } from "./Glyph";
import VoiceWave from "./VoiceWave";

const CAN: [GlyphName, string, string][] = [["building", "Guides you through a service", "Documents, nearest office on the map, a visit booked"], ["inbox", "Checks your reports", "Status, department and deadline"], ["users", "Adds your voice", "Supports an issue a neighbour raised"], ["mic", "Files a new report", "Asks what, where and how serious"]];

type Line = { who: "you" | "agent" | "tool"; text: string; href?: string; ok?: boolean; facts?: [string, string][]; name?: string; result?: unknown };
const words = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
/** A tool result as a few readable facts, not raw JSON. */
function facts(r: unknown): [string, string][] {
  if (Array.isArray(r)) return [["Found", `${r.length} ${r.length === 1 ? "item" : "items"}`]];
  if (!r || typeof r !== "object") return r == null ? [] : [["Result", String(r).slice(0, 120)]];
  return Object.entries(r as Record<string, unknown>).filter(([, v]) => v !== null && v !== undefined && v !== "" && (typeof v !== "object" || Array.isArray(v))).slice(0, 5).map(([k, v]) => [words(k), (Array.isArray(v) ? (v.every((x) => typeof x !== "object") ? v.join(", ") : `${v.length} items`) : String(v)).slice(0, 120)]);
}

const wa = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
const shareText = async (title: string, text: string) => { try { if (navigator.share) await navigator.share({ title, text }); else await navigator.clipboard.writeText(text); } catch { /* the person closed the share sheet */ } };
/* eslint-disable @typescript-eslint/no-explicit-any */
/** What a tool found, as a card the caller can read, open and share. Null means: show the plain facts instead. */
function rich(name: string, r: any): React.ReactNode | null {
  if (name === "municipal_help" && Array.isArray(r)) return r.map((f: any) => {
    const text = `${f.title}\nOffice: ${f.office} (${f.officer})\nBring: ${(f.documents || []).join(", ") || "no documents"}\nTakes: ${f.timeline}\n${f.steps}\nFrom Awaaz (pilot, sample guidance)`;
    return <div key={f.id} className="tc"><div className="tc-top"><b>{f.title}</b><span className="tc-tag">Sample guidance</span></div>
      <dl><div><dt>Office</dt><dd>{f.office}</dd></div><div><dt>Desk</dt><dd>{f.officer}</dd></div><div><dt>Takes</dt><dd>{f.timeline}</dd></div></dl>
      {f.documents?.length > 0 && <><span className="tc-h">Bring with you</span><ul className="tc-list">{f.documents.map((d: string) => <li key={d}><Glyph name="check" />{d}</li>)}</ul></>}
      <p className="tc-steps">{f.steps}</p>
      <div className="tc-acts"><a className="chip" href={mapLink(`${f.office} near Kolkata`)} target="_blank" rel="noopener"><Glyph name="pin" /> Find on map</a><a className="chip" href={wa(text)} target="_blank" rel="noopener"><Glyph name="send" /> WhatsApp</a><button type="button" className="chip" onClick={() => shareText(f.title, text)}><Glyph name="share" /> Share</button></div></div>;
  });
  if (name === "find_office" && r?.map_url) return <div className="tc"><div className="tc-top"><b>{r.office}</b><span className="tc-tag">Map search</span></div><p className="tc-steps">{r.desk} · near {r.near}. This opens a map search; Awaaz has no official address list in the pilot.</p><div className="tc-acts"><a className="btn primary sm" href={r.map_url} target="_blank" rel="noopener"><Glyph name="pin" /> Open in Google Maps</a></div></div>;
  if (name === "my_reports" && Array.isArray(r)) return r.length ? <div className="tc"><ul className="tc-rows">{r.map((t: any) => <li key={t.ticket_id}><span><b>{t.issue}</b><small>{t.ticket_id} · {t.department}</small></span><em>{t.status}</em></li>)}</ul><div className="tc-acts"><Link className="chip" href="/pulse"><Glyph name="inbox" /> Open My reports</Link></div></div> : <div className="tc"><p className="tc-steps">No reports from this device yet.</p></div>;
  if (name === "ward_priorities" && Array.isArray(r)) return <div className="tc"><ul className="tc-rows">{r.map((t: any) => <li key={t.ticket_id}><span><b>{t.issue}</b><small>{t.ward} · {t.reports} {t.reports === 1 ? "report" : "reports"} · {t.department}</small></span><Link className="chip" href={`/pulse?view=feed&issue=${t.ticket_id}`}>See</Link></li>)}</ul></div>;
  if (name === "file_report" && r?.ticket_id) { const text = `I reported a civic issue on Awaaz. Ticket ${r.ticket_id}, with ${r.department}, due by ${r.due_by}.`; return <div className="tc"><div className="tc-top"><b>Ticket {r.ticket_id}</b><span className="tc-tag">{r.status}</span></div><dl><div><dt>Department</dt><dd>{r.department}</dd></div><div><dt>Due by</dt><dd>{r.due_by}</dd></div><div><dt>Others affected</dt><dd>{r.other_people_affected}</dd></div></dl><div className="tc-acts"><Link className="chip" href="/pulse"><Glyph name="inbox" /> Track it</Link><a className="chip" href={wa(text)} target="_blank" rel="noopener"><Glyph name="send" /> WhatsApp</a><button type="button" className="chip" onClick={() => shareText("Awaaz ticket", text)}><Glyph name="share" /> Share</button></div></div>; }
  if (name === "book_appointment" && r?.token) return <div className="tc"><div className="tc-top"><b>Visit booked · {r.token}</b><span className="tc-tag">Pilot demo</span></div><dl><div><dt>Office</dt><dd>{r.office}</dd></div><div><dt>Day</dt><dd>{r.day}</dd></div><div><dt>Bring</dt><dd>{(r.bring || []).join(", ") || "Nothing"}</dd></div></dl></div>;
  return null;
}

/** Speech to speech with Gemini Live through our bridge, with barge-in. */
export default function LiveCall({ role, lang = "", hints, ask = "", who, autoStart, panel }: { panel?: boolean; role: "citizen" | "officer"; lang?: string; hints: string[]; ask?: string; who?: PersonaKey; autoStart?: boolean }) {
  const [speaking, setSpeaking] = useState(false);
  const me = who ?? (role === "officer" ? "voice" : "talk"), name = PERSONAS[me].name;
  const asked = useRef(false), [queued, setQueued] = useState("");
  const [state, setState] = useState<"idle" | "connecting" | "live">("idle");
  const [lines, setLines] = useState<Line[]>([]), [lat, setLat] = useState<number[]>([]);
  const [pending, setPending] = useState<{ id: string; name: string; args: Record<string, unknown> } | null>(null);
  const answer = (ok: boolean) => { if (pending) ws.current?.send(JSON.stringify({ type: "confirm", id: pending.id, ok })); setPending(null); };
  const [level, setLevel] = useState(0), [err, setErr] = useState(""), [text, setText] = useState(""), [where, setWhere] = useState("");
  const ws = useRef<WebSocket | null>(null), mic = useRef<(() => void) | null>(null), out = useRef<AudioContext | null>(null);
  const playing = useRef<AudioBufferSourceNode[]>([]), at = useRef(0), micLv = useRef(0), an = useRef<AnalyserNode | null>(null), talking = useRef(false), end = useRef<HTMLDivElement>(null);

  const add = (who: Line["who"], t: string) => setLines((l) => {
    const last = l.at(-1);
    return last && last.who === who && who !== "tool" ? [...l.slice(0, -1), { who, text: last.text + t }] : [...l, { who, text: t }];
  });
  const hush = () => { playing.current.forEach((s) => { try { s.stop(); } catch {} }); playing.current = []; at.current = 0; setSpeaking(false); };
  const hangUp = () => { mic.current?.(); mic.current = null; ws.current?.close(); ws.current = null; setPending(null); hush(); out.current?.close().catch(() => {}); out.current = null; an.current = null; micLv.current = 0; setState("idle"); setLevel(0); };

  const play = (buf: ArrayBuffer) => {
    const ctx = out.current; if (!ctx) return;
    const pcm = new Int16Array(buf), ab = ctx.createBuffer(1, pcm.length, 24000), ch = ab.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 0x8000;
    const src = ctx.createBufferSource(); src.buffer = ab; src.connect(an.current ?? ctx.destination);
    at.current = Math.max(at.current, ctx.currentTime + 0.04); src.start(at.current); at.current += ab.duration;
    playing.current.push(src); setSpeaking(true); src.onended = () => { playing.current = playing.current.filter((s) => s !== src); if (!playing.current.length) setSpeaking(false); };
  };

  const call = async () => {
    setErr(""); setLines([]); setLat([]); setState("connecting");
    out.current = new AudioContext(); const resumed = out.current.resume();
    an.current = out.current.createAnalyser(); an.current.fftSize = 256; an.current.connect(out.current.destination);
    // The microphone is opened inside the tap (iPhone requires it), before anything is awaited.
    const frames: ArrayBuffer[] = [];
    let target: WebSocket | null = null;
    const opening = openMic((pcm, l) => { setLevel(l); micLv.current = l; if (target?.readyState === 1) target.send(pcm.buffer as ArrayBuffer); else if (frames.length < 40) frames.push(pcm.buffer as ArrayBuffer); });
    opening.catch(() => {});
    await resumed.catch(() => {});
    const fix = role === "citizen" ? await findCaller() : null;
    const sock = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/live?role=${role}&lang=${lang}&agent=${me}${fix ? `&lat=${fix.lat}&lng=${fix.lng}` : ""}`);
    sock.addEventListener("open", () => sock.send(JSON.stringify({ type: "hello", cid: citizenId() })));
    sock.binaryType = "arraybuffer"; ws.current = sock;
    sock.onmessage = (e) => {
      if (typeof e.data !== "string") return play(e.data);
      const m = JSON.parse(e.data);
      if (m.type === "ready") { setState("live"); setWhere(`${m.model} · ${m.region}`); }
      else if (m.type === "transcript") add(m.who, m.text);
      else if (m.type === "interrupted") hush();
      else if (m.type === "confirm") setPending({ id: m.id, name: m.name, args: m.args });
      else if (m.type === "latency") setLat((l) => [...l, m.ms]);
      else if (m.type === "tool" && m.status !== "running") {
        setLines((l) => [...l, { who: "tool", text: words(m.name), ok: m.status === "done", facts: facts(m.result), name: m.name, result: m.result }]);
        const r = m.result as { token?: string; office?: string; day?: string; bring?: string[] } | undefined;
        if (m.name === "book_appointment" && r?.token) setLines((l) => [...l, { who: "tool", text: "Add this visit to Google Calendar", href: calendarLink(`Visit: ${r.office}`, `Token ${r.token}. Day asked for: ${r.day}. Bring: ${(r.bring || []).join(", ")}. Pilot demo booking.`) }]);
      }
      else if (m.type === "error") setErr(m.message);
    };
    sock.onclose = () => { if (ws.current === sock) hangUp(); };
    try {
      const close = await opening;
      if (ws.current !== sock) return close(); // hung up while the permission prompt was open
      mic.current = close; target = sock;
    }
    catch { setErr("No microphone. You can type to the agent instead."); }
  };
  const say = (v: string) => { if (!v.trim() || ws.current?.readyState !== 1) return; ws.current.send(JSON.stringify({ type: "text", text: v })); add("you", v); setText(""); };
  useEffect(() => { if (autoStart) { asked.current = false; call(); } return () => hangUp(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // A question brought over from another screen, or tapped before the call, is asked as soon as the line opens.
  useEffect(() => {
    if (state !== "live") return;
    const q = queued || (!asked.current ? ask : "");
    if (q) { asked.current = true; setQueued(""); say(q); }
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [lines]);
  const [secs, setSecs] = useState(0);
  useEffect(() => { if (state !== "live") return; setSecs(0); const i = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(i); }, [state]);
  const phase = state === "idle" ? "idle" : state === "connecting" ? "connecting" : speaking ? "speaking" : "listening";
  useEffect(() => { talking.current = speaking; }, [speaking]);
  /** The level the wave follows: the agent's own audio while it speaks, the microphone otherwise. */
  const heard = () => {
    const a = an.current; if (!talking.current || !a) return Math.min(1, micLv.current * 8);
    const d = new Uint8Array(a.fftSize); a.getByteTimeDomainData(d); let sum = 0; for (const v of d) sum += ((v - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / d.length) * 5);
  };
  const sorted = [...lat].sort((a, b) => a - b), p50 = sorted.length ? sorted[Math.ceil(sorted.length / 2) - 1] : null;

  return (
    <div className={`card live-call${panel ? " panel" : ""}`}>
      <div className="lc-main">
      <div className={`rec stage vstage ${phase}`} style={{ ["--lv" as string]: Math.min(1, level * 8) }}>
        {state !== "idle" && <div className="callbar"><span className={`live ${phase}`}>{phase === "connecting" ? "Connecting" : phase === "speaking" ? "Speaking" : "Listening"}</span>{state === "live" && <span className="ctime">{String(Math.floor(secs / 60)).padStart(2, "0")}:{String(secs % 60).padStart(2, "0")}</span>}{p50 !== null && <span className="clat" title="Median time to the first reply audio, including end-of-speech detection"><Glyph name="timer" />{ms(p50)} reply</span>}</div>}
        <VoiceWave tone={phase === "idle" ? "idle" : phase === "connecting" ? "think" : phase === "speaking" ? "speak" : "listen"} level={heard} />
        <Persona who={me} size={72} talking={speaking} />
        <button type="button" aria-label={state === "idle" ? "Start the call" : "End the call"} className={`mic ${state === "live" ? "live" : ""}`} onClick={state === "idle" ? call : hangUp} style={{ ["--lv" as string]: Math.min(1, level * 8) }}>
          {state === "idle" ? <svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.25 1Z" /></svg> : <svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2" /></svg>}
        </button>
        <p className="reclabel">{state === "idle" ? `Call ${name}` : state === "connecting" ? `Connecting to ${name}…` : speaking ? `${name} is speaking. Interrupt any time.` : `${name} is listening.`}</p>
        {state !== "idle" && where && <p className="muted small">{where}</p>}
        {err && <p className="err">{err}</p>}
      </div>
      {pending && <div className="verdict" role="alertdialog" aria-label="Confirm action"><b>Confirm before I do this: {words(pending.name).toLowerCase()}</b><dl className="cargs">{Object.entries(pending.args || {}).map(([k, v]) => <div key={k}><dt>{words(k)}</dt><dd>{String(v)}</dd></div>)}</dl><div className="row"><button className="btn primary sm" onClick={() => answer(true)}>Confirm</button><button className="btn sm" onClick={() => answer(false)}>Cancel</button></div></div>}
      {state === "idle" && ask && <p className="assistant solo"><span className="gdot" aria-hidden="true"><i /><i /><i /></span><span>Tap the phone and I will answer: “{ask}”</span></p>}
      <p className="muted small center-text">{state === "idle" ? "Or tap a question and I will start the call with it" : "Tap a question, or just speak"}</p>
      <div className="hints">{hints.map((h) => <button key={h} className="chip" disabled={state === "connecting"} onClick={() => { if (state === "live") say(h); else { asked.current = true; setQueued(h); call(); } }}>{h}</button>)}</div>
      </div>
      <div className="lc-side">
      {panel && lines.length === 0 && <div className="lc-empty"><b>{state === "idle" ? `What ${name} can do` : "The conversation appears here"}</b><ul>{CAN.map(([g, a, b]) => <li key={a}><i><Glyph name={g} /></i><span><b>{a}</b><small>{b}</small></span></li>)}</ul><p className="muted small">Speak in English, Hindi, Bengali, Tamil or Marathi, and interrupt whenever you like. Service answers come from a sample pilot corpus.</p></div>}
      {lines.length > 0 && <div className="transcript">{lines.map((l, i) => l.facts ? <div key={i} className={`toolcard ${l.ok ? "" : "failed"}`}><span className="thead"><Glyph name={l.ok ? "check" : "alert"} />{l.text}<em>{l.ok ? "done" : "did not work"}</em></span>{(l.ok && l.name && rich(l.name, l.result)) || (l.facts.length > 0 && <dl>{l.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>)}</div> : <p key={i} className={l.who}>{l.href ? <a href={l.href} target="_blank" rel="noopener">{l.text}</a> : l.text}</p>)}<div ref={end} /></div>}
      {state === "live" && <form className="row" onSubmit={(e) => { e.preventDefault(); say(text); }}><input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Or type to ${name}`} /><button className="btn">Send</button></form>}
      </div>
    </div>
  );
}
