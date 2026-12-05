"use client";
import { useEffect, useRef, useState } from "react";
import { hushAudio, openMic, unlockAudio, wavBlob } from "@/lib/client";
import { t } from "@/lib/i18n";
import { useLang } from "./Shell";

const MIC = "M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 15Zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.6a6 6 0 0 0 5-5.9Z";
const PAUSE_MS = 2200, NOTHING_MS = 9000;
const COPY = { en: ["Listening", "Stops by itself when you pause", "Stop recording"], hi: ["सुन रहा हूँ", "आप रुकेंगे तो अपने आप बंद होगा", "रिकॉर्डिंग रोकें"], bn: ["শুনছি", "আপনি থামলে নিজেই বন্ধ হবে", "রেকর্ডিং থামান"] };

export default function Recorder({ onAudio, onStart, onQuiet, side, max = 45 }: { onAudio: (b: Blob | null) => void; onStart?: () => void; onQuiet?: () => void; side?: React.ReactNode; max?: number }) {
  const { lang } = useLang();
  const [on, setOn] = useState(false), [secs, setSecs] = useState(0), [level, setLevel] = useState(0);
  const [url, setUrl] = useState(""), [err, setErr] = useState("");
  const chunks = useRef<Int16Array[]>([]), stop = useRef<(() => void) | null>(null), timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const ear = useRef({ heard: false, loudAt: 0, from: 0, peak: 0 });

  const finish = () => {
    if (!stop.current) return;
    clearInterval(timer.current); stop.current(); stop.current = null; setOn(false); setLevel(0);
    const samples = chunks.current.reduce((a, c) => a + c.length, 0);
    if (samples < 8000 || !ear.current.heard) { setErr(samples < 8000 ? "That was too short. Speak for a few seconds." : "I did not hear anything. Try again, a little closer."); onAudio(null); onQuiet?.(); return; }
    const blob = wavBlob(chunks.current); setUrl(URL.createObjectURL(blob)); onAudio(blob);
  };
  const end = useRef(finish); end.current = finish;
  const starting = useRef(false), gone = useRef(false);
  const start = async () => {
    if (starting.current) return; starting.current = true;
    hushAudio(); unlockAudio();
    setErr(""); setUrl(""); onAudio(null); onStart?.(); chunks.current = []; setSecs(0);
    ear.current = { heard: false, loudAt: 0, from: 0, peak: 0 };
    try {
      const close = await openMic((pcm, l) => {
        chunks.current.push(pcm); setLevel(l);
        const e = ear.current, now = Date.now();
        e.from ||= now; e.peak = Math.max(e.peak * 0.995, l);
        if (l > Math.max(0.012, e.peak * 0.18)) { e.loudAt = now; if (l > 0.02) e.heard = true; }
        if (e.heard ? now - e.loudAt > PAUSE_MS : now - e.from > NOTHING_MS) end.current();
      });
      if (gone.current) return close();
      stop.current = close;
      setOn(true);
      let s = 0; timer.current = setInterval(() => { setSecs(++s); if (s >= max) end.current(); }, 1000);
    } catch { setErr("Microphone access is needed. You can type instead."); }
    finally { starting.current = false; }
  };
  useEffect(() => { gone.current = false; return () => { gone.current = true; clearInterval(timer.current); stop.current?.(); }; }, []);
  useEffect(() => { if (!on) return; const key = (e: KeyboardEvent) => e.key === "Escape" && end.current(); window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [on]);

  return (
    <div className="rec">
      <div className="recrow">
        <div className="reccol">
          <button type="button" className="mic" onClick={start} aria-label={t("tapSpeak", lang)}><svg viewBox="0 0 24 24"><path d={MIC} /></svg></button>
          <span className="reclabel">{url ? t("again", lang) : t("tapSpeak", lang)}</span>
        </div>
        {side}
      </div>
      {url && <audio controls src={url} />}
      {err && <p className="err">{err}</p>}
      {on && <div className="recsheet" role="dialog" aria-modal="true" aria-label={COPY[lang][0]}>
        <div className="recbox">
          <div className="orb" style={{ ["--lv" as string]: Math.min(1, level * 9) }}><i /><i /><svg viewBox="0 0 24 24"><path d={MIC} /></svg></div>
          <b>{COPY[lang][0]} · {secs}s</b>
          <div className="recbars" aria-hidden="true">{Array.from({ length: 21 }, (_, i) => <i key={i} style={{ transform: `scaleY(${0.12 + Math.min(1, level * 10) * Math.abs(Math.sin(i * 1.3 + secs))})` }} />)}</div>
          <p className="muted small">{COPY[lang][1]}</p>
          <button type="button" className="btn stopbtn" onClick={finish} autoFocus><span className="sq" />{COPY[lang][2]}</button>
        </div>
      </div>}
    </div>
  );
}
