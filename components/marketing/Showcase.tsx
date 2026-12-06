"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Glyph, { type GlyphName } from "@/components/Glyph";
import Scene from "@/components/Scene";
import { ArrowIcon } from "@/components/Icons";

/* Everything on this page below the first screen. The screens inside the phones are illustrations built from
   the same parts as the product, and each one is labelled so; measured figures come from /api/stats. */

const Wave = ({ n = 5 }: { n?: number }) => <span className="lp-wave" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ ["--i" as string]: i }} />)}</span>;
const Phone = ({ children, label }: { children: React.ReactNode; label: string }) => <div className="lp-phone" role="img" aria-label={label}><span className="lp-notch" aria-hidden="true" /><div className="lp-screen" aria-hidden="true">{children}</div></div>;

/* ── The four screens of the story ── */
function Speak() {
  return (<div className="lp-s lp-speak">
    <small className="lp-bar">Report a problem</small>
    <div className="lp-orb"><i /><i /><Glyph name="mic" /></div>
    <b>Listening · 6s</b>
    <Wave n={21} />
    <p className="lp-bubble" lang="bn">“বেহালায় আমাদের গলিতে নর্দমা বন্ধ হয়ে জল জমে আছে।”</p>
    <div className="lp-thumb"><img src="/samples/pothole-before.jpg" alt="" /><span><Glyph name="check" />Photo ready</span></div>
  </div>);
}
function Understood() {
  const F: [string, string][] = [["Language", "Bengali"], ["Tone", "Frustrated"], ["Place", "Behala"], ["Personal details", "Hidden"]];
  return (<div className="lp-s">
    <small className="lp-bar">Understood</small>
    <div className="lp-card">
      <span className="lp-kind"><Glyph name="drop" /></span>
      <b>Blocked drain</b><small>Drainage</small>
      <p>The drain in the lane is blocked and water is standing.</p>
      <dl>{F.map(([k, v], i) => <div key={k} style={{ ["--i" as string]: i }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="lp-sev"><span>Severity</span>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= 4 ? "on" : ""} />)}<b>4 of 5</b></div>
    </div>
    <p className="lp-foot"><Glyph name="spark" />Words, place, urgency and tone in one pass</p>
  </div>);
}
function Routed() {
  return (<div className="lp-s">
    <small className="lp-bar">Routing agent</small>
    <ol className="lp-trace">
      <li><i><Glyph name="users" /></i><div><b>33 similar reports</b><small>Same issue, same ward</small></div></li>
      <li><i><Glyph name="building" /></i><div><b>Drainage &amp; Sewerage</b><small>Owner assigned</small></div></li>
      <li><i><Glyph name="timer" /></i><div><b>Due in 72 hours</b><small>Deadline set</small></div></li>
    </ol>
    <div className="lp-score"><b>10.67</b><span>priority = severity × ln(1 + reports)</span></div>
    <p className="lp-bubble out"><Wave />Your report has reached Drainage. It will be resolved within 72 hours.</p>
  </div>);
}
function Proved() {
  return (<div className="lp-s">
    <small className="lp-bar">Closure check</small>
    <div className="lp-ba"><figure><img src="/samples/pothole-before.jpg" alt="" /><figcaption>Before</figcaption></figure><figure><img src="/samples/pothole-after.jpg" alt="" /><figcaption>After</figcaption></figure></div>
    <p className="lp-verdict"><Glyph name="shield" /><span><b>Photo check: fixed</b>The pothole in the before photo has been filled and resurfaced.</span></p>
    <p className="lp-bubble out"><Wave />Your report is marked closed. Not fixed? You have 48 hours to object.</p>
    <span className="lp-pill">Object: not fixed</span>
  </div>);
}

const STORY: { k: string; h: string; p: string; chips: [GlyphName, string][]; href: string; cta: string; El: () => React.ReactElement; label: string }[] = [
  { k: "Say it", h: "Tap once and speak.", p: "English, Hindi, Bengali, Tamil or Marathi, or a mix. Add a photo or a short video if you have one. No app to install, no login, no form to fill.", chips: [["mic", "Voice first"], ["camera", "Photo or video"], ["speech", "5 languages"]], href: "/report", cta: "Report by voice", El: Speak, label: "Illustration: the recorder listening to a complaint in Bengali, with a photo attached" },
  { k: "Understood", h: "One pass hears everything.", p: "Gemini takes the words, the place, the urgency and the tone together, reads the photo, and hides names and phone numbers before anything is stored.", chips: [["spark", "One model call"], ["shield", "Names and numbers hidden"]], href: "/report", cta: "See it understand a report", El: Understood, label: "Illustration: the report understood as a blocked drain in Behala, severity 4 of 5" },
  { k: "Routed", h: "It reaches the right desk.", p: "A routing agent looks up similar reports, picks the department and sets the deadline. Every neighbour who says “me too” lifts the issue up that department’s list.", chips: [["route", "Agent routing"], ["users", "Neighbours add weight"], ["timer", "A deadline, shown"]], href: "/pulse", cta: "See what your ward is saying", El: Routed, label: "Illustration: the routing agent assigning Drainage and Sewerage with a 72 hour deadline" },
  { k: "Proved", h: "Closed only when it is fixed.", p: "An officer closes a ticket with an after-photo, and Gemini checks it against the before-photo. You hear the outcome in your own language and have 48 hours to object.", chips: [["shield", "Photo-checked closure"], ["volume", "Spoken update"], ["bell", "48 hours to object"]], href: "/login?as=officer", cta: "Open the Control Room", El: Proved, label: "Illustration: before and after photos with the check saying fixed, and the option to object" },
];

function Story() {
  const [step, setStep] = useState(0), refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (<section className="lp-story" id="how" aria-labelledby="how-h">
    <header className="lp-head"><p className="eyebrow">How it works</p><h2 id="how-h">From one spoken sentence to a fix you can check</h2><p className="lede">Four steps, all of them built and running in this prototype. Scroll to follow one complaint through.</p></header>
    <div className="lp-rail">
      <ol className="lp-steps">{STORY.map((s, i) => <li key={s.k} ref={(el) => { refs.current[i] = el; }} data-i={i} className={i === step ? "on" : ""}>
        <span className="lp-no" aria-hidden="true">{i + 1}</span>
        <div>
          <p className="lp-k">{s.k}</p><h3>{s.h}</h3><p>{s.p}</p>
          <ul className="lp-chips">{s.chips.map(([g, c]) => <li key={c}><Glyph name={g} />{c}</li>)}</ul>
          <div className="lp-inline"><Phone label={s.label}><s.El /></Phone></div>
          <Link className="lp-link" href={s.href}>{s.cta}<ArrowIcon /></Link>
        </div>
      </li>)}</ol>
      <div className="lp-stick" aria-hidden="true">
        <div className="lp-phone"><span className="lp-notch" /><div className="lp-screen">{STORY.map((s, i) => <div key={s.k} className={`lp-layer${i === step ? " on" : ""}`}><s.El /></div>)}</div></div>
        <div className="lp-dots">{STORY.map((s, i) => <i key={s.k} className={i === step ? "on" : ""} />)}</div>
        <small>Illustration built from the product’s own screens</small>
      </div>
    </div>
  </section>);
}

/* ── The feed, as a moving demo ── */
const REEL: { kind: string; sev: number; ward: string; title: string; sum: string; voices: number; dept: string; photo?: string }[] = [
  { kind: "road", sev: 5, ward: "Gariahat", title: "Pothole", sum: "Deep pothole near the bus stop. Two bikes skidded today.", voices: 87, dept: "Roads", photo: "/samples/pothole-before.jpg" },
  { kind: "streetlight", sev: 4, ward: "Park Street", title: "Light not working", sum: "The streetlights near the fountain have been off for three nights.", voices: 54, dept: "Lighting & Electrical" },
  { kind: "drainage", sev: 5, ward: "Behala", title: "Waterlogging", sum: "Water is standing knee deep near the bridge after the rain.", voices: 34, dept: "Drainage & Sewerage" },
];
function ReelDemo() {
  return (<section className="lp-split" aria-labelledby="reel-h">
    <div className="lp-copy">
      <p className="eyebrow">Ward Pulse</p>
      <h2 id="reel-h">Swipe your ward. Every issue speaks.</h2>
      <p className="lede">The issues around you, one per screen, most pressing first. Each one is read aloud as you reach it, so the feed works for people who cannot read it.</p>
      <ul className="lp-points">
        <li><i><Glyph name="volume" /></i><div><b>Voice on every swipe</b><span>Sound comes on with one tap and stays on. The same words are on screen.</span></div></li>
        <li><i><Glyph name="users" /></i><div><b>“Me too” is a vote</b><span>One tap adds your voice and moves the issue up the department’s list.</span></div></li>
        <li><i><Glyph name="camera" /></i><div><b>Photos, only by choice</b><span>A reporter’s photo appears only if they chose to show it.</span></div></li>
        <li><i><Glyph name="send" /></i><div><b>Share to WhatsApp</b><span>A link opens straight on that issue for your neighbours.</span></div></li>
      </ul>
      <Link className="btn primary lg" href="/pulse?view=feed"><Glyph name="reel" />Open the feed</Link>
    </div>
    <Phone label="Illustration: the issue feed moving from a pothole in Gariahat to a streetlight on Park Street to waterlogging in Behala, each with a speaking indicator">
      <div className="lp-track">{[...REEL, REEL[0]].map((x, i) => <div key={i} className={`rcard s${x.sev} lp-rc`}>
        <div className="rmedia">{x.photo ? <img src={x.photo} alt="" /> : <Scene kind={x.kind} />}</div>
        <div className="rtop"><span className="rchip"><b>#{(i % 3) + 1}</b>most pressing</span><span className="rchip st">Routed</span></div>
        <div className="rtext"><span className="rwhere"><Glyph name="pin" />{x.ward}</span><h3>{x.title}</h3><p className="rsum">{x.sum}</p>
          <div className="rvoice playing"><span className="rwave"><i /><i /><i /><i /><i /></span><span className="rvlabel">Speaking</span><span className="rbar"><i /></span></div></div>
        <div className="rrail"><span className="ract"><i><Glyph name="users" /></i><span><b>{x.voices}</b>Me too</span></span><span className="ract"><i><Glyph name="volume" /></i><span>Sound on</span></span><span className="ract"><i><Glyph name="share" /></i><span>Share</span></span></div>
      </div>)}</div>
    </Phone>
  </section>);
}

/* ── The city side ── */
const DOTS: [number, number, number, number][] = [[18, 70, 7, 3], [30, 52, 9, 4], [44, 60, 6, 3], [58, 30, 13, 5], [70, 40, 11, 4], [80, 22, 16, 5], [36, 80, 5, 2], [52, 76, 6, 2], [66, 58, 8, 3]];
function CityDemo() {
  return (<section className="lp-split rev" aria-labelledby="city-h">
    <div className="lp-copy">
      <p className="eyebrow">For municipal bodies</p>
      <h2 id="city-h">Hear the whole city, act on what matters first.</h2>
      <p className="lede">The Control Room turns hundreds of voices into one ordered list, and will not let a ticket close on a photo that does not show the fix.</p>
      <ul className="lp-points">
        <li><i><Glyph name="grid" /></i><div><b>Priority matrix</b><span>Severity against how many people reported it. The top-right corner is today’s work.</span></div></li>
        <li><i><Glyph name="shield" /></i><div><b>Closure that is checked</b><span>Gemini compares before and after. A weak photo needs a recorded override.</span></div></li>
        <li><i><Glyph name="megaphone" /></i><div><b>Voice campaigns</b><span>Ask the city a question aloud. Answers come back grouped into themes and stance.</span></div></li>
        <li><i><Glyph name="coin" /></i><div><b>Cost and latency per call</b><span>Every model call is metered and shown, not estimated.</span></div></li>
      </ul>
      <Link className="btn lg" href="/login?as=officer"><Glyph name="building" />Open the Control Room</Link>
    </div>
    <div className="lp-desk" role="img" aria-label="Illustration: the Control Room with a priority matrix, two queue rows and a refused closure">
      <div className="lp-deskbar" aria-hidden="true"><i /><i /><i /><span>Control Room</span></div>
      <div className="lp-deskbody" aria-hidden="true">
        <div className="lp-matrix">
          <small>Priority matrix</small>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="54" y="6" width="42" height="42" rx="4" className="hot" />{[25, 50, 75].map((y) => <line key={y} x1="4" x2="96" y1={y} y2={y} />)}</svg>
          {DOTS.map(([x, y, r, s], i) => <i key={i} className={`s${s}`} style={{ left: `${x}%`, top: `${y}%`, width: r * 2.4, height: r * 2.4, ["--i" as string]: i }} />)}
          <em>act first</em>
        </div>
        <ul className="lp-queue">
          <li><span className="lp-kind"><Glyph name="pothole" /></span><div><b>Pothole · Gariahat</b><small>87 voices · Roads · due Dec 9</small></div><strong>17.9</strong></li>
          <li><span className="lp-kind"><Glyph name="drop" /></span><div><b>Waterlogging · Behala</b><small>34 voices · Drainage · due Dec 9</small></div><strong>10.7</strong></li>
        </ul>
        <p className="lp-refuse"><Glyph name="alert" /><span><b>Gemini does not think this is fixed</b>The after-photo still shows the cave-in, unrepaired.</span></p>
      </div>
    </div>
  </section>);
}

/* ── What is built, at a glance ── */
function Built({ replyMs, cost }: { replyMs: string; cost: string }) {
  return (<section aria-labelledby="built-h">
    <header className="lp-head"><p className="eyebrow">Voice in every direction</p><h2 id="built-h">One engine, built end to end</h2></header>
    <div className="lp-bento">
      <Link href="/talk" className="lp-b wide">
        <div><span className="lp-ico"><Glyph name="phone" /></span><h3>A live voice agent</h3><p>Ask about a ticket, a certificate or an appointment and get an answer aloud. It files reports too, after reading them back to you.</p><b>Talk to Awaaz<ArrowIcon /></b></div>
        <div className="lp-call" aria-hidden="true"><span className="lp-orb sm"><i /><i /><Glyph name="phone" /></span><Wave n={15} /><strong>{replyMs}</strong><small>median reply, measured</small></div>
      </Link>
      <div className="lp-b">
        <span className="lp-ico"><Glyph name="speech" /></span><h3>Five languages, one line</h3><p>Speak in any of them or mix them. Replies come back in yours.</p>
        <div className="lp-langs" aria-hidden="true"><span>English</span><span lang="hi">हिन्दी</span><span lang="bn">বাংলা</span><span lang="ta">தமிழ்</span><span lang="mr">मराठी</span></div>
      </div>
      <Link href="/campaigns" className="lp-b">
        <span className="lp-ico"><Glyph name="megaphone" /></span><h3>The city asks aloud</h3><p>Voice campaigns turn spoken answers into themes and stance.</p>
        <div className="lp-stance" aria-hidden="true"><i style={{ flex: 58 }} /><i style={{ flex: 27 }} /><i style={{ flex: 15 }} /></div><small className="lp-cap" aria-hidden="true">For · unsure · against (illustration)</small>
        <b>Answer a question<ArrowIcon /></b>
      </Link>
      <div className="lp-b">
        <span className="lp-ico"><Glyph name="shield" /></span><h3>Private by design</h3><p>Names and numbers are hidden before a report is stored. Recordings are never played back to anyone.</p>
        <p className="lp-redact" aria-hidden="true">“Call me on <i>██████████</i>, I am <i>██████</i> from the corner shop.”</p>
      </div>
      <div className="lp-b">
        <span className="lp-ico"><Glyph name="coin" /></span><h3>Cost you can see</h3><p>Every model call is metered. This is the measured average to understand one spoken report.</p>
        <strong className="lp-big">{cost}</strong>
      </div>
    </div>
  </section>);
}

export default function Showcase({ replyMs, cost }: { replyMs: string; cost: string }) {
  return <><Story /><ReelDemo /><CityDemo /><Built replyMs={replyMs} cost={cost} /></>;
}
