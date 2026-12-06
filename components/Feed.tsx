"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Glyph, { type GlyphName } from "@/components/Glyph";
import Scene from "@/components/Scene";
import { ago, citizenId } from "@/lib/client";
import { STATE_LABEL } from "@/lib/lifecycle";
import { label } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const FLOW = ["New", "Routed", "InProgress", "Resolved", "Closed"] as const;
const SEV = ["", "Minor", "Low", "Moderate", "Serious", "Danger"];
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
const link = (id: string) => `${location.origin}/pulse?view=feed&issue=${id}`;
const words = (x: any) => `${label(x.subCategory)} in ${x.ward}: ${x.summary} If it affects you too, add your voice on Awaaz.`;
type Voice = "off" | "loading" | "playing" | "paused" | "ended" | "error";

/**
 * One issue per screen, swiped like a reel. Voice is the product, so each issue speaks as it comes into view:
 * the first tap anywhere turns the sound on (browsers require that tap), after which every swipe is heard.
 * Everything spoken is also on screen as text, and every control works from the keyboard.
 */
export default function Feed({ items, start, onSupport }: { items: any[]; start?: string; onSupport: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), jumped = useRef(false);
  const player = useRef<HTMLAudioElement | null>(null), clips = useRef(new Map<string, string>());
  const [at, setAt] = useState(0), [sound, setSound] = useState(false), [voice, setVoice] = useState<Voice>("off"), [prog, setProg] = useState(0);
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const cur = items[at]?.id as string | undefined;

  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { root: el, threshold: 0.6 });
    el.querySelectorAll(".rcard").forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [items.length]);
  useEffect(() => { if (jumped.current || !start || !items.length) return; const hit = items.find((x) => x.id === start); if (!hit) return; jumped.current = true; const el = box.current?.querySelector<HTMLElement>(`[data-id="${hit.id}"]`); if (el) box.current!.scrollTop = el.offsetTop; }, [start, items]);

  useEffect(() => {
    const a = (player.current = new Audio()), held = clips.current;
    const time = () => setProg(a.duration ? a.currentTime / a.duration : 0);
    const end = () => { setVoice("ended"); setProg(1); };
    a.addEventListener("timeupdate", time); a.addEventListener("ended", end);
    return () => { a.pause(); a.removeEventListener("timeupdate", time); a.removeEventListener("ended", end); held.forEach((u) => URL.revokeObjectURL(u)); held.clear(); };
  }, []);

  /** Speak the issue on screen. A short wait first, so flicking past several cards does not ask for each one. */
  useEffect(() => {
    const a = player.current; if (!a) return;
    a.pause(); setProg(0);
    if (!sound || !cur) { setVoice("off"); return; }
    let live = true; setVoice("loading");
    const wait = setTimeout(async () => {
      try {
        let url = clips.current.get(cur);
        if (!url) {
          const res = await fetch(`/api/ticket/${cur}/speech?summary=1`, { headers: { "x-citizen-id": citizenId() } });
          if (!res.ok) throw new Error("no voice");
          url = URL.createObjectURL(await res.blob()); clips.current.set(cur, url);
        }
        if (!live) return;
        a.src = url; await a.play(); if (live) setVoice("playing");
      } catch { if (live) setVoice("error"); }
    }, 420);
    return () => { live = false; clearTimeout(wait); };
  }, [cur, sound]);

  /* Scroll only the reel itself: scrollIntoView would also drag the whole page. */
  const go = useCallback((d: number) => { const el = box.current?.querySelectorAll<HTMLElement>(".rcard")[Math.max(0, Math.min(items.length - 1, at + d))]; if (el) box.current!.scrollTo({ top: el.offsetTop, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [at, items.length]);
  const say = (id: string, text: string) => { setNote({ id, text }); setTimeout(() => setNote((n) => (n?.id === id && n.text === text ? null : n)), 2600); };
  /** The tap that browsers need before any sound: start a silent clip inside it, then the real voice may follow. */
  const soundOn = () => { const a = player.current; if (a) { a.src = SILENCE; a.play().catch(() => {}); } setSound(true); };
  const tap = () => {
    const a = player.current; if (!a) return;
    if (!sound) return soundOn();
    if (voice === "playing") { a.pause(); setVoice("paused"); }
    else if (voice === "paused") { a.play().then(() => setVoice("playing")).catch(() => setVoice("error")); }
    else if (voice === "ended" || voice === "error") { a.currentTime = 0; a.play().then(() => setVoice("playing")).catch(() => setVoice("error")); }
  };
  const share = async (x: any) => {
    const data = { title: `Awaaz · ${label(x.subCategory)} in ${x.ward}`, text: words(x), url: link(x.id) };
    try { if (navigator.share) return await navigator.share(data); await navigator.clipboard.writeText(`${data.text} ${data.url}`); say(x.id, "Link copied"); }
    catch (e) { if ((e as Error).name !== "AbortError") say(x.id, "Could not share from this browser"); }
  };
  const Act = ({ icon, text, count, ...p }: { icon: GlyphName; text: string; count?: number } & React.ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" className="ract" {...p}><i><Glyph name={icon} /></i><span>{count != null && <b>{count}</b>}{count != null ? <><span aria-hidden="true">Me too</span><span className="sr-only">{text}</span></> : text}</span></button>;
  const VOICE: Record<Voice, string> = { off: "Tap for sound", loading: "Getting the voice…", playing: "Speaking", paused: "Paused · tap to go on", ended: "Tap to hear again", error: "Voice is not available right now" };

  if (!items.length) return <p className="muted">No open issues here.</p>;
  return (<div className="reelwrap">
    <div className="reel" ref={box} tabIndex={0} role="feed" aria-label="Issues in this area, one per screen. Arrow keys move between them, space plays or pauses the voice."
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); go(1); }
        if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); go(-1); }
        if ((e.key === " " || e.key === "k") && e.target === e.currentTarget) { e.preventDefault(); tap(); }
        if (e.key === "m") setSound((s) => !s);
      }}>
      {items.map((x, i) => {
        const on = i === at, step = FLOW.indexOf(x.status), v: Voice = on ? voice : "off";
        return <article key={x.id} className={`rcard s${x.severity}${x.photoId ? " hasphoto" : ""}${on && voice === "playing" ? " speaking" : ""}`} data-i={i} data-id={x.id} aria-posinset={i + 1} aria-setsize={items.length} aria-labelledby={`rt-${x.id}`} aria-describedby={`rs-${x.id}`}>
          <div className="rmedia" aria-hidden={!x.photoId}>{x.photoId ? <img src={`/api/ticket/${x.photoId}/photo`} alt={`Photo sent by a reporter: ${label(x.subCategory)} in ${x.ward}`} loading={i < 2 ? "eager" : "lazy"} /> : <Scene kind={x.type} />}</div>
          <button type="button" className="rtap" onClick={tap} aria-label={!sound ? "Turn the voice on" : v === "playing" ? "Pause the voice" : "Play the voice"}>
            {on && !sound && <span className="rbig"><Glyph name="volume" />Tap for sound</span>}
            {on && voice === "paused" && <span className="rbig round" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.500z" /></svg></span>}
          </button>
          <header className="rtop">
            <span className="rchip"><b>#{i + 1}</b>Most pressing</span>
            {(x.seed || x.synthetic) && <span className="rchip quiet">Sample data</span>}
            <span className={`rchip st ${x.status}`}>{STATE_LABEL[x.status as keyof typeof STATE_LABEL]}</span>
          </header>
          <div className="rtext">
            <span className="rcredit"><Glyph name={x.photoId ? "camera" : "spark"} />{x.photoId ? "Photo from a reporter" : "Illustration, not this place"}</span>
            <span className="rwhere"><Glyph name="pin" />{x.ward} · {ago(x.createdAt)}</span>
            <h3 id={`rt-${x.id}`}>{label(x.subCategory)}</h3>
            <p className="rsum" id={`rs-${x.id}`}>{x.summary}</p>
            <div className="rmeta">
              <span className="rsev" title={`Severity ${x.severity} of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= x.severity ? "on" : ""} />)}<em>{SEV[x.severity]}</em><span className="sr-only">, severity {x.severity} of 5</span></span>
              <span className="rdept"><Glyph name="building" />{x.department || "Being routed"}{x.slaDueAt && ` · due ${new Date(x.slaDueAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}</span>
            </div>
            <ol className="rsteps" aria-label={`Progress: ${STATE_LABEL[x.status as keyof typeof STATE_LABEL]}, step ${step + 1} of ${FLOW.length}`}>{FLOW.map((st, k) => <li key={st} className={k <= step ? "on" : ""} aria-hidden="true" />)}</ol>
            <div className={`rvoice ${v}`} aria-live={on ? "polite" : "off"}>
              <span className="rwave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
              <span className="rvlabel">{VOICE[v]}</span>
              <span className="rbar" aria-hidden="true"><i style={{ transform: `scaleX(${on ? prog : 0})` }} /></span>
            </div>
          </div>
          <div className="rrail">
            {x.mine ? <Act icon="check" text="Yours" disabled /> : <Act icon="users" text={x.supported ? "You added your voice" : "Me too: add my voice"} count={x.frequency} aria-pressed={!!x.supported} disabled={x.supported} onClick={() => onSupport(x.id)} />}
            <Act icon={sound ? "volume" : "mute"} text={sound ? "Sound on" : "Sound off"} aria-pressed={sound} aria-label={sound ? "Turn the voice off" : "Turn the voice on"} onClick={() => (sound ? setSound(false) : soundOn())} />
            <a className="ract" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`${words(x)} ${typeof location === "undefined" ? "" : link(x.id)}`)}`}><i><Glyph name="send" /></i><span>WhatsApp</span></a>
            <Act icon="share" text="Share" onClick={() => share(x)} />
            {note && note.id === x.id && <span className="rtoast" role="status">{note.text}</span>}
          </div>
        </article>;
      })}
    </div>
    <div className="rnav">
      <button type="button" aria-label="Previous issue" disabled={at === 0} onClick={() => go(-1)}><Glyph name="up" /></button>
      <span aria-live="off">{at + 1}<small>of {items.length}</small></span>
      <button type="button" aria-label="Next issue" disabled={at >= items.length - 1} onClick={() => go(1)}><Glyph name="down" /></button>
    </div>
  </div>);
}
