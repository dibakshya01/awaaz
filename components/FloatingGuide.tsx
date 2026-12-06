"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GuideFace } from "@/components/Avatar";
import { citizenId, hushAudio, openMic, playClip, unlockAudio, wavBlob } from "@/lib/client";
import { quietFix } from "@/lib/location";
import { useLang } from "./Shell";

type Pos = { r: number; b: number };
type Bubble = { text: string; goto?: string; pending?: { name: string; args: Record<string, unknown> } } | null;
const SIZE = 66, EDGE = 8, HOLD_MS = 450, MAX_SECS = 30, OFF = "awaaz_guide_off", AT = "awaaz_guide_at";
const MIC = "M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 15Zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.6a6 6 0 0 0 5-5.9Z";
const clamp = (p: Pos): Pos => ({ r: Math.min(Math.max(EDGE, p.r), Math.max(EDGE, window.innerWidth - SIZE - EDGE)), b: Math.min(Math.max(EDGE, p.b), Math.max(EDGE, window.innerHeight - SIZE - EDGE)) });
const home = (): Pos => ({ r: 14, b: window.innerWidth <= 760 ? 88 : 22 });
const words = (s: string) => s.replace(/_/g, " ");
const pretty = (args: Record<string, unknown>) => Object.entries(args).map(([k, v]) => `${words(k)}: ${String(v)}`).join(" · ").slice(0, 220);

/**
 * A floating voice guide on every screen. Hold the red button and speak; it listens only while held.
 * Press and hold the face to pick it up and move it; drop it on the cross at the bottom to hide it for this visit.
 */
export default function FloatingGuide({ where }: { where: string }) {
  const { lang } = useLang(), router = useRouter();
  const [off, setOff] = useState(true), [pos, setPos] = useState<Pos>({ r: 14, b: 22 });
  const [phase, setPhase] = useState<"idle" | "rec" | "think" | "speak">("idle"), [drag, setDrag] = useState(false), [over, setOver] = useState(false);
  const [bubble, setBubble] = useState<Bubble>(null), [secs, setSecs] = useState(0), [level, setLevel] = useState(0), [busy, setBusy] = useState(false);
  const last = useRef(""), held = useRef(false), starting = useRef(false), stopMic = useRef<(() => void) | null>(null), chunks = useRef<Int16Array[]>([]), heard = useRef(false), timer = useRef<ReturnType<typeof setInterval>>(undefined), fade = useRef<ReturnType<typeof setTimeout>>(undefined);
  const g = useRef<{ timer?: ReturnType<typeof setTimeout>; id?: number; sx: number; sy: number; on: boolean }>({ sx: 0, sy: 0, on: false });
  const posRef = useRef(pos); posRef.current = pos;

  useEffect(() => {
    try { if (sessionStorage.getItem(OFF) === "1") return; const s = JSON.parse(localStorage.getItem(AT) || "null"); setPos(clamp(s && typeof s.r === "number" ? s : home())); } catch { setPos(clamp(home())); }
    setOff(false);
    const fit = () => setPos((p) => clamp(p));
    window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit);
  }, []);
  useEffect(() => () => { clearInterval(timer.current); clearTimeout(fade.current); stopMic.current?.(); }, []);

  const say = useCallback((b: Bubble, keep = false) => { clearTimeout(fade.current); setBubble(b); if (b && !keep) fade.current = setTimeout(() => setBubble(null), 16000); }, []);
  const play = (audio?: string) => { if (!audio) return setPhase("idle"); setPhase("speak"); playClip(`data:audio/wav;base64,${audio}`, () => setPhase("idle")); };

  const send = async (blob: Blob) => {
    setPhase("think"); setBusy(true); say({ text: "One moment…" }, true);
    try {
      const fix = await quietFix(); const f = new FormData(); f.set("audio", blob, "guide.wav"); if (fix) { f.set("lat", String(fix.lat)); f.set("lng", String(fix.lng)); } f.set("lang", lang); f.set("where", where); f.set("mode", where.startsWith("/control") ? "officer" : "citizen"); f.set("last", last.current);
      const res = await fetch("/api/assist", { method: "POST", body: f, headers: { "x-citizen-id": citizenId() } });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "I could not answer just now.");
      last.current = j.reply; say({ text: j.reply, goto: j.goto, pending: j.pending }, !!j.pending); play(j.audio);
    } catch (e) { setPhase("idle"); say({ text: (e as Error).message }); }
    setBusy(false);
  };
  const confirm = async (p: NonNullable<Bubble>["pending"]) => {
    if (!p) return; setPhase("think"); setBusy(true); say({ text: "Doing it…" }, true);
    try {
      const res = await fetch("/api/assist/confirm", { method: "POST", headers: { "content-type": "application/json", "x-citizen-id": citizenId() }, body: JSON.stringify({ ...(await quietFix().then((x) => (x ? { lat: x.lat, lng: x.lng } : {}))), name: p.name, args: p.args, lang, mode: where.startsWith("/control") ? "officer" : "citizen" }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "That did not work.");
      last.current = j.reply; say({ text: j.reply }); play(j.audio);
    } catch (e) { setPhase("idle"); say({ text: (e as Error).message }); }
    setBusy(false);
  };

  const finish = () => {
    if (!stopMic.current) return;
    clearInterval(timer.current); stopMic.current(); stopMic.current = null; setLevel(0);
    const n = chunks.current.reduce((a, c) => a + c.length, 0);
    if (n < 8000 || !heard.current) { setPhase("idle"); say({ text: n < 8000 ? "Hold the red button the whole time you speak, then let go." : "I did not hear anything. Hold the button and speak a little closer." }); return; }
    send(wavBlob(chunks.current));
  };
  const endRef = useRef(finish); endRef.current = finish;
  const begin = async () => {
    if (starting.current || stopMic.current || busy) return; starting.current = true;
    hushAudio(); unlockAudio(); say(null); chunks.current = []; heard.current = false; setSecs(0);
    try {
      const close = await openMic((pcm, l) => { chunks.current.push(pcm); setLevel(l); if (l > 0.02) heard.current = true; });
      stopMic.current = close; setPhase("rec");
      if (!held.current) return endRef.current();
      let s = 0; timer.current = setInterval(() => { setSecs(++s); if (s >= MAX_SECS) endRef.current(); }, 1000);
    } catch { say({ text: "I need the microphone. Allow it in your browser, then hold the red button again." }); }
    finally { starting.current = false; }
  };
  const micDown = (e: React.PointerEvent) => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ } held.current = true; begin(); };
  const micUp = () => { held.current = false; if (stopMic.current) endRef.current(); };
  const micKeys = { onKeyDown: (e: React.KeyboardEvent) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); held.current = true; begin(); } }, onKeyUp: (e: React.KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); micUp(); } } };

  // Press and hold the face to pick it up.
  const faceDown = (e: React.PointerEvent) => {
    if (e.button > 0) return; const s = g.current; s.sx = e.clientX; s.sy = e.clientY; s.on = false; s.id = e.pointerId;
    const el = e.currentTarget as HTMLElement;
    s.timer = setTimeout(() => { s.on = true; try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ } navigator.vibrate?.(18); setDrag(true); say(null); }, HOLD_MS);
  };
  const faceMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s.on) { if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) > 12) clearTimeout(s.timer); return; }
    const p = clamp({ r: window.innerWidth - e.clientX - SIZE / 2, b: window.innerHeight - e.clientY - SIZE / 2 }); setPos(p);
    const cx = window.innerWidth - p.r - SIZE / 2, cy = window.innerHeight - p.b - SIZE / 2;
    setOver(Math.hypot(cx - window.innerWidth / 2, cy - (window.innerHeight - 58)) < 74);
  };
  const faceUp = () => {
    const s = g.current; clearTimeout(s.timer);
    if (s.on) {
      s.on = false; setDrag(false);
      if (over) { try { sessionStorage.setItem(OFF, "1"); } catch { /* ignore */ } setOff(true); }
      else { try { localStorage.setItem(AT, JSON.stringify(posRef.current)); } catch { /* ignore */ } }
      setOver(false); return;
    }
    say(bubble ? null : { text: "Hold the red button and tell me what you need. Hold my face to move me." });
  };

  if (off) return null;
  const left = pos.r > window.innerWidth / 2 === false;
  const dock = typeof window !== "undefined" && pos.b > window.innerHeight / 2;
  return (<>
    {drag && <div className={`fg-close ${over ? "hot" : ""}`} role="img" aria-label="Drop here to hide the guide for this visit"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg></div>}
    <div className={`fgd ${phase} ${drag ? "drag" : ""}`} style={{ right: pos.r, bottom: pos.b }} aria-label="Awaaz voice guide">
      {bubble && !drag && <div className={`fg-bubble ${left ? "l" : "r"} ${dock ? "dn" : "up"}`} role="status" aria-live="polite">
        <button type="button" className="fg-x" aria-label="Close message" onClick={() => say(null)}>×</button>
        <p>{bubble.text}</p>
        {bubble.pending && <div className="fg-ask"><span>{words(bubble.pending.name)}{Object.keys(bubble.pending.args).length ? `: ${pretty(bubble.pending.args)}` : ""}</span>
          <div><button type="button" className="fg-btn ok" disabled={busy} onClick={() => confirm(bubble.pending)}>Confirm</button><button type="button" className="fg-btn" disabled={busy} onClick={() => say(null)}>Cancel</button></div></div>}
        {bubble.goto && !bubble.pending && <button type="button" className="fg-btn ok" onClick={() => { router.push(bubble.goto!); say(null); }}>Take me there</button>}
      </div>}
      <div className="fg-face" onPointerDown={faceDown} onPointerMove={faceMove} onPointerUp={faceUp} onPointerCancel={faceUp} onContextMenu={(e) => e.preventDefault()} role="img" aria-label="Awaaz guide. Hold to move.">
        <GuideFace talking={phase === "speak"} />
      </div>
      <button type="button" className={`fg-rec ${phase === "rec" ? "on" : ""}`} onPointerDown={micDown} onPointerUp={micUp} onPointerCancel={micUp} onLostPointerCapture={micUp} onContextMenu={(e) => e.preventDefault()} {...micKeys}
        aria-label="Hold to talk to the Awaaz guide" style={{ ["--lv" as string]: Math.min(1, level * 9) }} disabled={phase === "think"}>
        {phase === "rec" ? <><i /><b>{secs}s</b></> : <svg viewBox="0 0 24 24"><path d={MIC} /></svg>}
      </button>
    </div>
  </>);
}
