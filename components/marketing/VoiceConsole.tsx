"use client";
import { useEffect, useRef, useState } from "react";
import Glyph from "@/components/Glyph";

type Word = [string, ("place" | "issue")?];
interface Scene { lang: string; code: string; words: Word[]; issue: string; ward: string; sev: number; tone: string; dept: string; sla: string; reply: string }
/** Three illustrative reports. Deadlines follow the routing guide in lib/agents.ts (urgency 4: about 48 h, 3: about 96 h). */
const SCENES: Scene[] = [
  { lang: "Bengali", code: "bn", words: [["বেহালায়", "place"], ["আমাদের"], ["গলিতে"], ["নর্দমা", "issue"], ["বন্ধ", "issue"], ["হয়ে"], ["জল"], ["জমে"], ["আছে।"]], issue: "Blocked drain", ward: "Behala", sev: 4, tone: "Frustrated", dept: "Drainage & Sewerage", sla: "48 h", reply: "আপনার অভিযোগটি পাঠানো হয়েছে।" },
  { lang: "Hindi", code: "hi", words: [["पार्क", "place"], ["स्ट्रीट", "place"], ["में"], ["तीन"], ["दिन"], ["से"], ["स्ट्रीट", "issue"], ["लाइट", "issue"], ["खराब"], ["है।"]], issue: "Streetlight out", ward: "Park Street", sev: 3, tone: "Concerned", dept: "Lighting & Electrical", sla: "96 h", reply: "आपकी शिकायत भेज दी गई है।" },
  { lang: "English", code: "en", words: [["There"], ["is"], ["a"], ["huge"], ["pothole", "issue"], ["right"], ["outside"], ["the"], ["bus", "place"], ["stop.", "place"]], issue: "Pothole", ward: "Gariahat", sev: 4, tone: "Concerned", dept: "Roads", sla: "48 h", reply: "Your report is with Roads, due in 48 hours." },
];
const PHASES = ["Listening", "Understanding", "Routing", "Speaking back"];
/** Start of each phase in ms, then the end of the scene. */
const T = [0, 2800, 4800, 6600, 9800];

/** The hero visual: one spoken report moving through the four things Awaaz does with it. An illustration, not live data. */
export default function VoiceConsole() {
  const [now, setNow] = useState(T[4] - 1); // the finished state, until motion is known to be welcome
  const [scene, setScene] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(3);
  const phase = now < T[1] ? 0 : now < T[2] ? 1 : now < T[3] ? 2 : 3;
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t0 = performance.now();
    const i = setInterval(() => {
      const t = performance.now() - t0;
      if (t >= T[4]) { t0 = performance.now(); setScene((s) => (s + 1) % SCENES.length); setNow(0); } else setNow(t);
    }, 110);
    return () => clearInterval(i);
  }, []);

  // The voice itself: four layered waves whose height follows the phase (loud while speaking, quiet while routing).
  useEffect(() => {
    const c = canvas.current, g = c?.getContext("2d");
    if (!c || !g) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, amp = 0.5, w = 0, h = 0, frame = 0, colour = "#2450e6";
    const size = () => { const r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); w = r.width; h = r.height; c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); };
    size();
    const ro = new ResizeObserver(size); ro.observe(c);
    const draw = (ms: number) => {
      const p = phaseRef.current;
      if (frame++ % 20 === 0) colour = getComputedStyle(c).getPropertyValue(p === 3 ? "--ok" : "--action").trim() || colour;
      amp += ([1, 0.45, 0.2, 0.85][p] - amp) * 0.06;
      g.clearRect(0, 0, w, h);
      for (let layer = 0; layer < 4; layer++) {
        g.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const u = (x / w) * 2 - 1, envelope = (1 - u * u) ** 2;
          const y = h / 2 + Math.sin(u * (5 + layer * 1.7) + ms / (420 - layer * 60) + layer) * envelope * amp * h * (0.42 - layer * 0.07);
          if (x) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.strokeStyle = colour; g.globalAlpha = [0.9, 0.5, 0.3, 0.18][layer]; g.lineWidth = layer ? 1.5 : 2.2; g.stroke();
      }
      g.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const s = SCENES[scene];
  const shown = phase > 0 ? s.words.length : Math.ceil(s.words.length * Math.min(1, now / (T[1] - 500)));
  const chips = phase < 1 ? 0 : phase > 1 ? 5 : Math.min(5, 1 + Math.floor((now - T[1]) / 380));
  const facts: [string, string][] = [["Language", s.lang], ["Issue", s.issue], ["Place", s.ward], ["Urgency", `${s.sev} of 5`], ["Tone", s.tone]];
  return (
    <div className="vc" role="img" aria-label="Illustration: a spoken complaint being understood, routed and answered">
      <div className="vc-bar"><span className="vc-live"><i />Voice intelligence</span><span className="vc-tag">Example · {s.lang}</span></div>
      <div className={`vc-stage p${phase}`}><canvas ref={canvas} /><span className="vc-orb"><Glyph name={phase === 3 ? "volume" : phase === 0 ? "mic" : "spark"} /></span></div>
      <ol className="vc-steps">{PHASES.map((p, i) => <li key={p} className={i === phase ? "on" : i < phase ? "done" : ""}>{p}</li>)}</ol>
      <p className="vc-say" lang={s.code}>{s.words.slice(0, shown).map(([word, kind], i) => <span key={i} className={phase >= 1 && kind ? `ent k-${kind}` : ""}>{word} </span>)}{phase === 0 && <i className="vc-caret" />}</p>
      <div className="vc-chips">{facts.map(([k, v], i) => <span key={k} className={i < chips ? "in" : ""}><small>{k}</small>{v}</span>)}</div>
      <div className={`vc-ticket ${phase >= 2 ? "in" : ""}`}><span className="vc-ring" style={{ ["--p" as string]: s.sev / 5 }}><b>{s.sla}</b></span><div><small>Routed to</small><b>{s.dept}</b><span>Deadline set from urgency and repeat reports</span></div><Glyph name="route" /></div>
      <p className={`vc-reply ${phase >= 3 ? "in" : ""}`} lang={s.code}><Glyph name="volume" />{s.reply}</p>
    </div>
  );
}
