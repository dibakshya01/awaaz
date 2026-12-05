"use client";
/** A short nudge at the top of a screen: what this is for and what to try first. */
export default function Guide({ title, children, chips, onPick }: { title: string; children?: React.ReactNode; chips?: string[]; onPick?: (c: string) => void }) {
  return (<aside className="guide">
    <span className="gdot" aria-hidden="true"><i /><i /><i /></span>
    <div><b>{title}</b>{children && <p>{children}</p>}
      {chips && <div className="gchips">{chips.map((c, i) => onPick ? <button type="button" key={c} className="chip" onClick={() => onPick(c)}>{c}</button> : <span key={c}><em>{i + 1}</em>{c}</span>)}</div>}</div>
  </aside>);
}
