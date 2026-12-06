"use client";
import { useEffect, useState } from "react";

const VOICES = [["বেহালায় আমাদের গলিতে জল জমে আছে।", "Behala"], ["There is a deep pothole outside the bus stop.", "Gariahat"], ["तीन रातों से सड़क की बत्ती बंद है।", "Park Street"], ["How do I get a birth certificate?", "Dum Dum"], ["Garbage has not been collected for four days.", "Tollygunge"], ["ম্যানহোলটা খোলা পড়ে আছে, বাচ্চারা যাতায়াত করে।", "Salt Lake"], ["Move the market, but keep the vendors.", "New Town"], ["पानी कल सुबह से नहीं आया।", "Shyambazar"]];

/** A river of sample voices: what the city hears. Decorative, so screen readers get one line instead. */
export function Voices() {
  const row = (list: string[][], rev = false) => <div className={`lane ${rev ? "rev" : ""}`}><div>{[...list, ...list].map(([v, w], i) => <span key={i} className="say"><i className="wave"><i /><i /><i /><i /><i /></i>{v}<small>{w}</small></span>)}</div></div>;
  return (<div className="voices" aria-label="Sample voices from the pilot wards">
    <div aria-hidden="true">{row(VOICES.slice(0, 4))}{row(VOICES.slice(4), true)}</div>
    <p className="muted small center-text">Sample voices, in three languages</p>
  </div>);
}

/** Tells a first-time visitor there is more below, then gets out of the way. */
export function ScrollCue() {
  const [gone, setGone] = useState(false);
  useEffect(() => { const f = () => setGone(window.scrollY > 220); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  // A small peek down and back, so it is felt that there is more below. Any touch, wheel or key cancels it.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || location.hash) return;
    let busy = false; const timers: ReturnType<typeof setTimeout>[] = [];
    const stop = () => { busy = true; timers.forEach(clearTimeout); };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, stop, { passive: true, once: true }));
    const peek = () => {
      if (busy || document.hidden || window.scrollY > 4) return;
      const d = Math.round(Math.min(150, window.innerHeight * 0.17));
      window.scrollTo({ top: d, behavior: "smooth" });
      timers.push(setTimeout(() => { if (!busy && Math.abs(window.scrollY - d) < 12) window.scrollTo({ top: 0, behavior: "smooth" }); }, 900));
    };
    timers.push(setTimeout(peek, 1500), setTimeout(peek, 7000));
    return () => { stop(); events.forEach((e) => window.removeEventListener(e, stop)); };
  }, []);
  return <button type="button" aria-label="See how it works" className={`cue2 ${gone ? "gone" : ""}`} tabIndex={gone ? -1 : 0} onClick={() => document.getElementById("more")?.scrollIntoView({ behavior: "smooth" })}><i aria-hidden="true" /><i aria-hidden="true" /><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 6 6 6 6-6" /><path d="m6 13 6 6 6-6" /></svg></span></button>;
}

/**
 * On laptop and desktop windows each landing section is sized to the window: it is measured, then scaled so its
 * content fills the space under the header without spilling, and centred there. Re-run when the window changes.
 */
export function Fit() {
  useEffect(() => {
    const run = () => {
      const head = document.querySelector<HTMLElement>("header.top")?.offsetHeight ?? 80;
      const banner = document.querySelector<HTMLElement>(".landing>.reviewer");
      document.documentElement.style.setProperty("--lp-head", `${head}px`);
      document.querySelectorAll<HTMLElement>(".landing>section:not(.lp-story):not(.closing)").forEach((s) => {
        s.style.removeProperty("zoom"); s.style.removeProperty("min-height");
        if (window.innerWidth <= 1000) return;
        let room = window.innerHeight - head;
        if (banner && s.classList.contains("hero2")) room -= banner.offsetHeight + 30;
        let z = 1;
        for (let k = 0; k < 3; k++) {
          s.style.setProperty("min-height", "0px"); s.style.setProperty("zoom", String(z));
          const natural = s.getBoundingClientRect().height / z;
          z = Math.max(0.7, Math.min(1.3, room / natural));
        }
        s.style.setProperty("zoom", z.toFixed(3)); s.style.setProperty("min-height", `${(room / z).toFixed(1)}px`);
      });
    };
    run();
    const timers = [setTimeout(run, 400), setTimeout(run, 1600)];
    window.addEventListener("resize", run); document.fonts?.ready.then(run).catch(() => {});
    return () => { timers.forEach(clearTimeout); window.removeEventListener("resize", run); };
  }, []);
  return null;
}

/** Sections rise into place as they are reached, and a thin line shows how far down you are. */
export function Reveal() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>(".landing > section:not(.hero2), .landing > .proof, .landing > .voices")];
    let io: IntersectionObserver | undefined;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io!.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
      for (const el of els) if (el.getBoundingClientRect().top > innerHeight * 0.9) { el.classList.add("pre"); io.observe(el); }
    }
    const f = () => setP(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    f(); addEventListener("scroll", f, { passive: true });
    return () => { io?.disconnect(); removeEventListener("scroll", f); };
  }, []);
  return <div className="progressline" style={{ transform: `scaleX(${p})` }} aria-hidden="true" />;
}

/** Counts up once when the number first arrives. */
export function Count({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(to);
    let raf = 0; const start = performance.now();
    const step = (now: number) => { const k = Math.min(1, (now - start) / 1100); setV(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{v}</>;
}
