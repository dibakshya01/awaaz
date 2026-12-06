"use client";
import { useEffect, useState, useLayoutEffect } from "react";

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
  return <button type="button" aria-label="See how it works" className={`cue2 ${gone ? "gone" : ""}`} tabIndex={gone ? -1 : 0} onClick={() => document.getElementById("more")?.scrollIntoView({ behavior: "smooth" })}><i aria-hidden="true" /><i aria-hidden="true" /><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 6 6 6 6-6" /><path d="m6 13 6 6 6-6" /></svg></span></button>;
}

/**
 * On laptop and desktop windows each landing section is sized to the window: it is measured, then scaled so its
 * content fills the space under the header without spilling, and centred there. Re-run when the window changes.
 */
export function Fit() {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>(".landing");
    if (!root) return;
    const PROPS = ["zoom", "min-height", "width", "margin-left"];
    let head = 80, over = 0;
    const run = () => {
      head = document.querySelector<HTMLElement>("header.top")?.offsetHeight ?? 80;
      const banner = root.querySelector<HTMLElement>(":scope>.reviewer");
      over = banner ? banner.offsetHeight + 14 : 0;
      document.documentElement.style.setProperty("--lp-head", `${head}px`);
      document.documentElement.style.setProperty("--lp-over", `${over}px`);
      const wide = window.innerWidth > 1000, box = root.clientWidth;
      root.querySelectorAll<HTMLElement>(":scope>section:not(.lp-story):not(.closing)").forEach((s) => {
        PROPS.forEach((p) => s.style.removeProperty(p)); s.classList.remove("tight");
        if (!wide) return;
        const room = window.innerHeight - head - (s.classList.contains("hero2") ? over : 0);
        // The section may use the full window width when it is enlarged, so two columns never get squeezed.
        const size = (z: number) => {
          const shown = Math.max(box, Math.min(window.innerWidth - 96, box * z));
          s.style.setProperty("zoom", String(z)); s.style.setProperty("min-height", "0px");
          s.style.setProperty("width", `${shown / z}px`); s.style.setProperty("margin-left", `${(box - shown) / 2 / z}px`);
          return s.getBoundingClientRect().height / z;
        };
        let natural = size(1), z = 1;
        if (natural > room) { s.classList.add("tight"); natural = size(1); }
        for (let k = 0; k < 4; k++) { z = Math.max(0.8, Math.min(1.45, room / natural)); natural = size(z); }
        s.style.setProperty("zoom", z.toFixed(3)); s.style.setProperty("min-height", `${(room / z).toFixed(1)}px`);
      });
      root.classList.add("fitted");
    };
    run();
    let t: ReturnType<typeof setTimeout>;
    const later = () => { clearTimeout(t); t = setTimeout(run, 120); };
    window.addEventListener("resize", later); document.fonts?.ready.then(run).catch(() => {});
    // When a scroll comes to rest between two sections, carry on to the one in the direction of travel, so a
    // section always sits squarely in the window. Never pulls back, and leaves the long story section free.
    let from = window.scrollY, aim: number | null = null, st: ReturnType<typeof setTimeout>;
    const settle = () => {
      const y = window.scrollY, dir = Math.sign(y - from); from = y;
      if (aim != null && Math.abs(y - aim) < 3) { aim = null; return; }
      aim = null;
      if (!dir || window.innerWidth <= 1000) return;
      const room = window.innerHeight - head, max = document.documentElement.scrollHeight - window.innerHeight;
      const tops = [...root.querySelectorAll<HTMLElement>(":scope>section,:scope>.voices")].map((e) => {
        // Sections that have not risen into place yet are drawn a little lower; measure where they will rest.
        const lift = new DOMMatrix(getComputedStyle(e).transform).m42 * (parseFloat(e.style.zoom) || 1);
        return Math.round(e.getBoundingClientRect().top - lift + y - head - (e.classList.contains("hero2") ? over : 0));
      });
      // Close to a section start: finish on it. Otherwise go on to the next one in the direction of travel.
      const near = tops.reduce((a, v) => (Math.abs(v - y) < Math.abs(a - y) ? v : a), tops[0]);
      const to = Math.abs(near - y) < room * 0.06 ? near : dir > 0 ? tops.find((v) => v > y + 2) : [...tops].reverse().find((v) => v < y - 2);
      if (to == null || Math.abs(to - y) < 3 || Math.abs(to - y) >= room || to > max + 2) return;
      aim = to;
      window.scrollTo({ top: to, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    const onScroll = () => { clearTimeout(st); st = setTimeout(settle, 130); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(t); clearTimeout(st); window.removeEventListener("resize", later); window.removeEventListener("scroll", onScroll); };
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
      for (const el of els) if (el.getBoundingClientRect().top > innerHeight * 0.9) { [...el.children].forEach((c, k) => (c as HTMLElement).style.setProperty("--k", String(Math.min(k, 6)))); el.classList.add("pre"); io.observe(el); }
    }
    // A gentle drift on the first screen, and the header link of the section you are in lights up.
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, hero = document.querySelector<HTMLElement>(".landing .hero2");
    const links = [...document.querySelectorAll<HTMLAnchorElement>("header.top nav a[href^='/#']")];
    const marks = links.map((a) => document.getElementById(a.getAttribute("href")!.slice(2)));
    let raf = 0;
    const f = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setP(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
        if (hero && !calm) hero.style.setProperty("--drift", `${Math.min(60, scrollY * 0.07).toFixed(1)}px`);
        links.forEach((a, i) => { const m = marks[i]; const on = !!m && m.getBoundingClientRect().top < innerHeight * 0.45 && m.getBoundingClientRect().bottom > innerHeight * 0.3; a.classList.toggle("here", on); });
      });
    };
    f(); addEventListener("scroll", f, { passive: true });
    return () => { io?.disconnect(); cancelAnimationFrame(raf); removeEventListener("scroll", f); };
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
