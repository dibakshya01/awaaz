import Link from "next/link";

const SCENARIOS = [
  ["A pothole outside a bus stop", "A resident speaks for fifteen seconds and adds a photo. The report is classified, the phone number redacted, Roads assigned with a deadline. When the officer attaches a repair photo, it is checked against the original, and the resident has 48 hours to object before the closure becomes final."],
  ["Eighty-eight voices, one hotspot", "In a replay of 500 synthetic voice notes in five languages, repeated reports of the same issue in one ward rose to the top of the priority list without anyone reading them one by one."],
  ["Asking before deciding", "A municipality asks whether a weekend market should move. Spoken replies are grouped into access, livelihood, waste, parking and safety, with a spoken briefing for the commissioner."],
];
export default function Brochure() {
  return (<div className="narrow brochure">
    <p className="eyebrow">Awaaz brochure</p>
    <h2>Hear everyone. Fix the right things first. Prove it.</h2>
    <p>Awaaz is a voice-first grievance platform for municipal bodies. Citizens speak in their own language. Officers get a ranked queue, agent routing, voice campaigns and a closed loop with the citizen.</p>
    <div className="video"><iframe src="https://www.youtube-nocookie.com/embed/gE8Vxz1IDeo?rel=0" title="Awaaz in two minutes" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
    <p className="muted small">Awaaz in two minutes. Test voices and photos are synthetic; screens have gained features since the recording. <a href="https://youtu.be/gE8Vxz1IDeo" target="_blank" rel="noopener">Watch on YouTube ↗</a></p>
    <h3>Illustrative pilot scenarios</h3>
    <p className="muted small">These come from the prototype running on sample wards with synthetic and test data. They are not customer results.</p>
    {SCENARIOS.map(([h, b]) => <div key={h} className="card result"><b>{h}</b><p>{b}</p></div>)}
    <h3>What a ward pilot includes</h3>
    <ul><li>Voice, photo and typed intake with no app install</li><li>Control Room with severity × frequency priority</li><li>Spoken and written status callbacks</li><li>Voice campaigns with themes</li><li>Redaction, input screening and role-based access</li></ul>
    <div className="row"><Link className="btn primary" href="/#coverage">Book a free demo</Link><Link className="btn" href="/report">Try the citizen side</Link></div>
  </div>);
}
