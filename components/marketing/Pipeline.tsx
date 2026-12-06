import Glyph, { type GlyphName } from "@/components/Glyph";

const STEPS: [GlyphName, string, string][] = [
  ["mic", "Speak", "In your own language, with a photo."],
  ["spark", "Understand", "Gemini hears words, urgency and emotion."],
  ["route", "Route", "An agent picks the department and deadline."],
  ["wrench", "Fix", "Officers work the highest priority first."],
  ["shield", "Prove", "Gemini checks the after-photo."],
  ["bell", "Tell", "The citizen hears the outcome and has 48 hours to object."],
];
/** The closed loop as a connected flow: six nodes on one moving line. */
export function Pipeline() {
  return (<ol className="pipe">{STEPS.map(([g, k, d], i) => <li key={k} style={{ ["--i" as string]: i }}><span className="pnode"><Glyph name={g} /></span><b>{k}</b><span className="pdesc">{d}</span></li>)}</ol>);
}

const FIELDS: [string, string, number][] = [["Language", "Bengali", 96], ["Issue", "Blocked drain", 92], ["Place", "Behala", 88], ["Urgency", "4 of 5", 80], ["Emotion", "Frustrated", 74]];
/** One spoken sentence on the left, what the model reads out of it on the right. An illustration, not live data. */
export function Insight() {
  return (<div className="card insight">
    <div className="heard">
      <p className="eyebrow">One spoken sentence</p>
      <div className="bars" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ ["--i" as string]: i }} />)}</div>
      <p className="quote" lang="bn">“বেহালায় আমাদের গলিতে নর্দমা বন্ধ হয়ে জল জমে আছে।”</p>
      <p className="muted small">“The drain in our lane in Behala is blocked and water is standing.”</p>
    </div>
    <div className="read">
      <p className="eyebrow"><Glyph name="spark" /> What Gemini reads in one pass</p>
      <ul>{FIELDS.map(([k, v, c], i) => <li key={k} style={{ ["--i" as string]: i }}><span>{k}</span><b>{v}</b><em style={{ ["--c" as string]: `${c}%` }} aria-hidden="true" /></li>)}</ul>
      <div className="routed"><Glyph name="route" /><span>Routed to <b>Drainage</b> · due in <b>48 hours</b></span></div>
      <p className="muted small">Illustration of a single report. Measured figures are shown above and in the Control Room.</p>
    </div>
  </div>);
}
