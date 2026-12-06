"use client";
import { useEffect, useRef, useState } from "react";
import { hushAudio, openMic, unlockAudio, wavBlob } from "@/lib/client";
import { t } from "@/lib/i18n";
import { Spark } from "./Logo";
import { useLang } from "./Shell";
import VoiceWave, { type WaveTone } from "./VoiceWave";

const MIC = "M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 15Zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.6a6 6 0 0 0 5-5.9Z";
const STEPS = ["Listening", "Understanding", "Routing", "Speaking back"];
const COPY = { en: ["Listening", "Let go when you are done", "Hold to speak"], hi: ["सुन रहा हूँ", "बोल लें तो बटन छोड़ दें", "बोलने के लिए दबाए रखें"], bn: ["শুনছি", "বলা শেষ হলে ছেড়ে দিন", "বলতে চেপে ধরে রাখুন"] };

export default function Recorder({ onAudio, onStart, onQuiet, side, max = 45, stage = -1, listen = 0, reply = false }: { stage?: number; listen?: number; reply?: boolean; onAudio: (b: Blob | null) => void; onStart?: () => void; onQuiet?: () => void; side?: React.ReactNode; max?: number }) {
  const { lang } = useLang();
  const [on, setOn] = useState(false), [secs, setSecs] = useState(0), [level, setLevel] = useState(0);
  const [url, setUrl] = useState(""), [err, setErr] = useState("");
  const chunks = useRef<Int16Array[]>([]), stop = useRef<(() => void) | null>(null), timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const lv = useRef(0);
  const ear = useRef({ heard: false, loudAt: 0, from: 0, peak: 0 });

  const finish = () => {
    if (!stop.current) return;
    clearInterval(timer.current); stop.current(); stop.current = null; setOn(false); setLevel(0); lv.current = 0;
    const samples = chunks.current.reduce((a, c) => a + c.length, 0);
    if (samples < 8000 || !ear.current.heard) { setErr(samples < 8000 ? "That was too short. Hold the button the whole time you speak." : "I did not hear anything. Hold the button, speak a little closer, then let go."); onAudio(null); onQuiet?.(); return; }
    const blob = wavBlob(chunks.current); setUrl(URL.createObjectURL(blob)); onAudio(blob);
  };
  const end = useRef(finish); end.current = finish;
  const starting = useRef(false), gone = useRef(false), held = useRef(false);
  /** Hold-to-talk: recording runs only while the button is held down, by mouse, finger or key. */
  const start = async () => {
    if (starting.current || stop.current) return; starting.current = true;
    hushAudio(); unlockAudio();
    setErr(""); setUrl(""); onAudio(null); onStart?.(); chunks.current = []; setSecs(0);
    ear.current = { heard: false, loudAt: 0, from: 0, peak: 0 };
    try {
      const close = await openMic((pcm, l) => {
        chunks.current.push(pcm); setLevel(l); lv.current = l;
        const e = ear.current; if (l > 0.02) e.heard = true;
      });
      if (gone.current) return close();
      stop.current = close;
      if (!held.current) { stop.current = close; setOn(true); end.current(); return; } // let go before the microphone was ready
      setOn(true);
      let s = 0; timer.current = setInterval(() => { setSecs(++s); if (s >= max) end.current(); }, 1000);
    } catch { setErr("Microphone access is needed. You can type instead."); }
    finally { starting.current = false; }
  };
  useEffect(() => { gone.current = false; return () => { gone.current = true; clearInterval(timer.current); stop.current?.(); }; }, []);
  const down = (e: React.PointerEvent<HTMLButtonElement>) => { if (e.button > 0) return; e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* older browsers */ } held.current = true; start(); };
  const up = () => { held.current = false; if (stop.current) end.current(); };
  const keys = { onKeyDown: (e: React.KeyboardEvent) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); held.current = true; start(); } }, onKeyUp: (e: React.KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); up(); } } };

  const cur = on ? 0 : stage, clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const tone: WaveTone = on ? "listen" : stage === 1 || stage === 2 ? "think" : "idle";
  return (
    <div className={`rec vstage ${on ? "listening" : tone === "think" ? "thinking" : url ? "heard" : "idle"}`}>
      <VoiceWave tone={tone} level={() => Math.min(1, lv.current * 9)} />
      <div className="vs-top">
        <span className="vs-state" role="status">{stage === 1 || stage === 2 ? <Spark className="spin" /> : <i />}{on ? `${COPY[lang][0]} · ${clock}` : stage === 1 ? "Understanding" : stage === 2 ? "Routing" : stage >= 4 ? "Sent" : reply ? "Asha is waiting for your answer" : url ? "Recorded" : "Ready"}</span>
        <span className="vs-note">{on ? COPY[lang][1] : `Hold the button while you speak · up to ${max} seconds`}</span>
      </div>
      <div className="recrow">
        <div className="reccol">
          <button type="button" className={`mic ptt${on ? " live" : ""}${reply && !on ? " nudge" : ""}`} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onContextMenu={(e) => e.preventDefault()} {...keys} aria-label={COPY[lang][2]} style={{ ["--lv" as string]: Math.min(1, level * 9) }}>{on ? <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" /></svg> : <svg viewBox="0 0 24 24"><path d={MIC} /></svg>}</button>
          <span className="reclabel">{on ? COPY[lang][1] : reply ? "Hold to answer" : url ? "Hold to record again" : COPY[lang][2]}</span>
        </div>
        {side}
      </div>
      <ol className="vsteps" aria-label="What happens to your voice">{STEPS.map((s, i) => <li key={s} className={i === cur ? "on" : i < cur || (cur < 0 && !!url && i === 0) ? "done" : ""}>{s}</li>)}</ol>
      {url && !on && <audio controls src={url} aria-label="Your recording" />}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
