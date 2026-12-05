"use client";
import { useEffect, useState } from "react";

const SCENES = [
  { lang: "বাংলা", say: "বেহালায় আমাদের গলিতে নর্দমা বন্ধ হয়ে জল জমে আছে।", type: "Blocked drain, Behala", dept: "Drainage & Sewerage", reply: "আপনার অভিযোগটি পাঠানো হয়েছে।" },
  { lang: "हिन्दी", say: "पार्क स्ट्रीट में तीन दिन से स्ट्रीट लाइट खराब है।", type: "Streetlight, Park Street", dept: "Lighting & Electrical", reply: "आपकी शिकायत भेज दी गई है।" },
  { lang: "English", say: "There is a huge pothole right outside the bus stop.", type: "Pothole, Gariahat", dept: "Roads", reply: "Fixed, and checked against your photo." },
];
const STEPS = 5;

/** An illustration of the loop: voice, words, ticket, owner, and the voice that comes back. */
export default function HeroDemo() {
  const [tick, setTick] = useState(STEPS - 1);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setTick(0);
    const i = setInterval(() => setTick((t) => t + 1), 1300);
    return () => clearInterval(i);
  }, []);
  const s = SCENES[Math.floor(tick / (STEPS + 1)) % SCENES.length], step = Math.min(STEPS - 1, tick % (STEPS + 1));
  return (
    <div className="frame" role="img" aria-label="Illustration: a spoken complaint becoming a resolved ticket">
      <div className="frame-bar"><span>Example report</span><span lang="mul">{s.lang}</span></div>
      <div className={`bars ${step === 0 || step === 4 ? "on" : ""}`}>{Array.from({ length: 21 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 83) % 620}ms` }} />)}</div>
      <div className="flow" key={s.lang}>
        <p className="bubble say">{s.say}</p>
        <p className={`bubble ${step >= 1 ? "show" : ""}`}><small>Understood</small>{s.type}</p>
        <p className={`bubble ${step >= 2 ? "show" : ""}`}><small>Routed to</small>{s.dept}</p>
        <p className={`bubble done ${step >= 3 ? "show" : ""}`}><small>Spoken back</small>{s.reply}</p>
      </div>
    </div>
  );
}
