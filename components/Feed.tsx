"use client";
import { useEffect, useRef, useState } from "react";
import Glyph, { type GlyphName } from "@/components/Glyph";
import Scene from "@/components/Scene";
import { ago, hushAudio, playFrom } from "@/lib/client";
import { STATE_LABEL } from "@/lib/lifecycle";
import { label } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const FLOW = ["New", "Routed", "InProgress", "Resolved", "Closed"] as const;
const SEV = ["", "Minor", "Low", "Moderate", "Serious", "Danger"];
const link = (id: string) => `${location.origin}/pulse?view=feed&issue=${id}`;
const words = (x: any) => `${label(x.subCategory)} in ${x.ward}: ${x.summary} If it affects you too, add your voice on Awaaz.`;

/** One issue per screen, swiped like a reel: picture, what is wrong, where it stands, and three things to do about it. */
export default function Feed({ items, start, onSupport }: { items: any[]; start?: string; onSupport: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), jumped = useRef(false);
  const [at, setAt] = useState(0), [speaking, setSpeaking] = useState(""), [note, setNote] = useState<{ id: string; text: string } | null>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { root: el, threshold: 0.6 });
    el.querySelectorAll(".fcard").forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [items.length]);
  useEffect(() => { if (jumped.current || !start || !items.length) return; const hit = items.find((x) => x.id === start); if (!hit) return; jumped.current = true; box.current?.querySelector(`[data-id="${hit.id}"]`)?.scrollIntoView({ block: "start" }); }, [start, items.length]);
  const go = (d: number) => box.current?.querySelectorAll(".fcard")[Math.max(0, Math.min(items.length - 1, at + d))]?.scrollIntoView({ block: "start", behavior: "smooth" });
  const say = (id: string, text: string) => { setNote({ id, text }); setTimeout(() => setNote((n) => (n?.id === id && n.text === text ? null : n)), 2600); };
  const listen = (x: any) => { setSpeaking(x.id); playFrom(`/api/ticket/${x.id}/speech?summary=1`).catch((e) => say(x.id, e.message)).finally(() => setSpeaking("")); };
  const share = async (x: any) => {
    const data = { title: `Awaaz · ${label(x.subCategory)} in ${x.ward}`, text: words(x), url: link(x.id) };
    try { if (navigator.share) return await navigator.share(data); await navigator.clipboard.writeText(`${data.text} ${data.url}`); say(x.id, "Link copied"); }
    catch (e) { if ((e as Error).name !== "AbortError") say(x.id, "Could not share from this browser"); }
  };
  const [auto, setAuto] = useState(false);
  const listenRef = useRef(listen); listenRef.current = listen;
  /** Voice first: with this on, every issue is read aloud as it comes into view. */
  useEffect(() => { if (!auto || !items[at]) return; hushAudio(); const w = setTimeout(() => listenRef.current(items[at]), 650); return () => clearTimeout(w); }, [auto, at, items]);
  const Act = ({ icon, text, ...p }: { icon: GlyphName; text: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" className="fact" {...p}><i><Glyph name={icon} /></i><span>{text}</span></button>;
  if (!items.length) return <p className="muted">No open issues here.</p>;
  return (<div className="feedwrap">
    <div className="feed" ref={box} tabIndex={0} aria-label="Issues in this area, one per screen" onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); go(1); } if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); go(-1); } }}>
      {items.map((x, i) => <article key={x.id} className={`fcard s${x.severity}${x.emergency ? " urgent" : ""}`} data-i={i} data-id={x.id}>
        <div className={`fart${x.photoId ? " hasphoto" : ""}`}>{x.photoId ? <img className="fphoto" src={`/api/ticket/${x.photoId}/photo`} alt={`Photo sent with this report: ${label(x.subCategory)} in ${x.ward}`} loading="lazy" /> : <Scene kind={x.type} />}
          {x.photoId && <span className="fcredit"><Glyph name="camera" />Photo from a reporter</span>}
          <span className="frank">#{i + 1}<small>most pressing</small></span>
          <span className={`state ${x.status}`}>{STATE_LABEL[x.status as keyof typeof STATE_LABEL]}</span>
          {(x.seed || x.synthetic) && <span className="fsample">Sample data</span>}
        </div>
        <div className="fbody">
          <span className="ptag"><Glyph name="pin" />{x.ward} · {ago(x.createdAt)}</span>
          <h3>{label(x.subCategory)}</h3>
          <p className="fsum">{x.summary}</p>
          <div className="pmeta"><span className={`sevm s${x.severity}`} title={`Severity ${x.severity} of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= x.severity ? "on" : ""} />)}<em>{SEV[x.severity]}</em></span><span className="vcount"><Glyph name="speech" />{x.frequency} {x.frequency === 1 ? "voice" : "voices"}</span></div>
          <p className="fwhy">{x.frequency > 1 ? `${x.frequency} neighbours have raised this.` : "One neighbour has raised this."} Every “Me too” counts as one more voice and moves it up the department’s list.</p>
          <ol className="stepper" aria-label="Progress">{FLOW.map((st, k) => <li key={st} className={k < FLOW.indexOf(x.status) ? "done" : k === FLOW.indexOf(x.status) ? "on" : ""}><i />{STATE_LABEL[st]}</li>)}</ol>
          <p className="fdept"><Glyph name="building" /><span><b>{x.department || "Being routed"}</b>{x.slaDueAt && ` · due ${new Date(x.slaDueAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}</span></p>
        </div>
        <div className="frail">
          {x.mine ? <Act icon="check" text="Yours" disabled /> : <Act icon="users" text={x.supported ? "Added" : "Me too"} aria-pressed={x.supported} disabled={x.supported} onClick={() => onSupport(x.id)} />}
          <Act icon="volume" text={speaking === x.id ? "Loading" : "Listen"} disabled={!!speaking} onClick={() => listen(x)} />
          <a className="fact" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`${words(x)} ${typeof location === "undefined" ? "" : link(x.id)}`)}`}><i><Glyph name="send" /></i><span>WhatsApp</span></a>
          <Act icon="share" text="Share" onClick={() => share(x)} />
          {note && note.id === x.id && <span className="ftoast" role="status">{note.text}</span>}
        </div>
      </article>)}
    </div>
    <div className="fnav"><button type="button" className={`chip fauto${auto ? " on" : ""}`} aria-pressed={auto} onClick={() => { if (auto) hushAudio(); setAuto(!auto); }}><Glyph name="volume" />{auto ? "Reading aloud" : "Read aloud"}</button><button type="button" className="chip" aria-label="Previous issue" disabled={at === 0} onClick={() => go(-1)}><Glyph name="up" /></button><span>{at + 1} / {items.length}</span><button type="button" className="chip" aria-label="Next issue" disabled={at >= items.length - 1} onClick={() => go(1)}><Glyph name="down" /></button></div>
  </div>);
}
