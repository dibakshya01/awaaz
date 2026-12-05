"use client";
import { useState } from "react";
import { PERSONAS, type PersonaKey } from "@/lib/personas";
import { Persona } from "./Avatar";
import LiveCall from "./LiveCall";
import { useLang } from "./Shell";

/** The person on duty for this screen: who they are, what to ask, and a call that opens right here. */
export default function AgentCard({ who, children }: { who: PersonaKey; children?: React.ReactNode }) {
  const { lang } = useLang(), p = PERSONAS[who];
  const [open, setOpen] = useState(false), [first, setFirst] = useState("");
  return (<section className="agentcard card" style={{ ["--accent" as string]: p.accent }}>
    <div className="agenthead">
      <Persona who={who} size={64} />
      <div className="grow"><b>{p.name} <span>{p.title}</span></b>{children && <p>{children}</p>}</div>
      <button type="button" className={`btn ${open ? "" : "primary"}`} onClick={() => { setFirst(""); setOpen(!open); }}>{open ? "Close" : `Talk to ${p.name}`}</button>
    </div>
    {!open && <div className="gchips">{p.hints.map((h) => <button type="button" key={h} className="chip" onClick={() => { setFirst(h); setOpen(true); }}>“{h}”</button>)}</div>}
    {open && <LiveCall key={first} role={p.role} lang={p.role === "citizen" ? lang : ""} who={who} hints={[...p.hints]} ask={first} autoStart={!!first} />}
  </section>);
}
