"use client";
import { useEffect, useRef } from "react";

export type WaveTone = "idle" | "listen" | "think" | "speak";
const COLOUR: Record<WaveTone, string> = { idle: "--action", listen: "--ok", think: "--warn", speak: "--action" };

/**
 * The voice, drawn live: layered waves whose height follows the real sound level (the microphone while
 * listening, the agent's audio while it speaks). Decorative only; the state is always also written as text.
 */
export default function VoiceWave({ tone, level }: { tone: WaveTone; level: () => number }) {
  const canvas = useRef<HTMLCanvasElement>(null), now = useRef({ tone, level });
  useEffect(() => { now.current = { tone, level }; });

  useEffect(() => {
    const c = canvas.current, g = c?.getContext("2d");
    if (!c || !g) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, amp = 0.1, w = 0, h = 0, frame = 0, colour = "#2450e6", last: WaveTone | "" = "";
    const size = () => { const r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); w = r.width; h = r.height; c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); };
    size();
    const ro = new ResizeObserver(size); ro.observe(c);
    const draw = (ms: number) => {
      const { tone: t, level: get } = now.current, lv = Math.max(0, Math.min(1, get()));
      if (t !== last || frame % 30 === 0) { colour = getComputedStyle(c).getPropertyValue(COLOUR[t]).trim() || colour; last = t; }
      frame++;
      const want = t === "idle" ? 0.16 : t === "think" ? 0.22 + 0.1 * Math.sin(ms / 260) : 0.14 + lv * 0.86;
      amp += (want - amp) * (want > amp ? 0.35 : 0.08);
      g.clearRect(0, 0, w, h);
      for (let layer = 0; layer < 4; layer++) {
        g.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const u = (x / w) * 2 - 1, envelope = (1 - u * u) ** 2;
          const y = h / 2 + Math.sin(u * (5 + layer * 1.7) + ms / (420 - layer * 60) + layer) * envelope * amp * h * (0.44 - layer * 0.07);
          if (x) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.strokeStyle = colour; g.globalAlpha = [0.85, 0.5, 0.3, 0.18][layer]; g.lineWidth = layer ? 1.5 : 2.2; g.stroke();
      }
      g.globalAlpha = 1;
      raf = still ? window.setTimeout(() => draw(0), 500) : requestAnimationFrame(draw);
    };
    draw(0);
    return () => { if (still) clearTimeout(raf); else cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return <canvas ref={canvas} className="vwave" aria-hidden="true" />;
}
