"use client";
import { useEffect, useRef, useState } from "react";
import { openMic, wavBlob } from "@/lib/client";
import { t } from "@/lib/i18n";
import { useLang } from "./Shell";

export default function Recorder({ onAudio, max = 45 }: { onAudio: (b: Blob | null) => void; max?: number }) {
  const { lang } = useLang();
  const [on, setOn] = useState(false), [secs, setSecs] = useState(0), [level, setLevel] = useState(0);
  const [url, setUrl] = useState(""), [err, setErr] = useState("");
  const chunks = useRef<Int16Array[]>([]), stop = useRef<(() => void) | null>(null), timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const finish = () => {
    if (!stop.current) return;
    clearInterval(timer.current); stop.current(); stop.current = null; setOn(false); setLevel(0);
    const samples = chunks.current.reduce((a, c) => a + c.length, 0);
    if (samples < 8000) { setErr("That was too short. Speak for a few seconds."); onAudio(null); return; }
    const blob = wavBlob(chunks.current); setUrl(URL.createObjectURL(blob)); onAudio(blob);
  };
  const starting = useRef(false), gone = useRef(false);
  const start = async () => {
    if (starting.current) return; starting.current = true;
    setErr(""); setUrl(""); onAudio(null); chunks.current = []; setSecs(0);
    try {
      const close = await openMic((pcm, l) => { chunks.current.push(pcm); setLevel(l); });
      if (gone.current) return close();
      stop.current = close;
      setOn(true);
      let s = 0; timer.current = setInterval(() => { setSecs(++s); if (s >= max) finish(); }, 1000);
    } catch { setErr("Microphone access is needed. You can type instead."); }
    finally { starting.current = false; }
  };
  useEffect(() => { gone.current = false; return () => { gone.current = true; clearInterval(timer.current); stop.current?.(); }; }, []);

  return (
    <div className="rec">
      <button type="button" className={`mic ${on ? "live" : ""}`} onClick={on ? finish : start} style={{ ["--lv" as string]: Math.min(1, level * 8) }} aria-label={on ? t("stop", lang) : t("tapSpeak", lang)}>
        {on ? <svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2" /></svg> : <svg viewBox="0 0 24 24"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 15Zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.6a6 6 0 0 0 5-5.9Z" /></svg>}
      </button>
      <p className="reclabel">{on ? `${t("stop", lang)} · ${secs}s` : url ? t("again", lang) : t("tapSpeak", lang)}</p>
      {url && <audio controls src={url} />}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
