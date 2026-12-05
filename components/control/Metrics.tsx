"use client";
import { useState } from "react";
import { ago, ms, usd } from "@/lib/client";

/* eslint-disable @typescript-eslint/no-explicit-any */
const NAME: Record<string, string> = { understand: "Voice report understanding", route_agent: "Routing agent", reply_agent: "Reply agent", live_turn: "Live voice turn", tts: "Spoken output", verify_fix: "Photo verification", campaign_reply: "Campaign answer", campaign_synthesis: "Campaign synthesis" };
export default function Metrics({ d }: { d: any }) {
  const [sel, setSel] = useState<number | null>(null);
  const m = sel === null ? null : d.recent[sel];
  return (<>
    <div className="card scroll"><table><thead><tr><th>Step</th><th>Calls</th><th>Classified p50</th><th>First token p50</th><th>Model p50</th><th>Model p95</th><th>End to end p50</th><th>End to end p95</th><th>Avg cost</th><th>Total</th></tr></thead>
      <tbody>{d.metrics.steps.map((s: any) => <tr key={s.step}><td>{NAME[s.step]}</td><td>{s.calls}</td><td>{ms(s.classifiedP50)}</td><td>{ms(s.ttftP50)}</td><td>{ms(s.llmP50)}</td><td>{ms(s.llmP95)}</td><td>{ms(s.e2eP50)}</td><td>{ms(s.e2eP95)}</td><td>{usd(s.avgCostUsd)}</td><td>{usd(s.totalCostUsd)}</td></tr>)}</tbody></table></div>
    <p className="muted small">Targets: classification p50 under 1.5 s, live turn p50 under 0.8 s. Speech is understood inside the single Gemini call, so there is no separate speech-to-text hop. Cost = tokens × published list price. {d.metrics.failedCalls} failed call(s).</p>
    {d.replay.totalCalls > 0 && <div className="card result"><b>Bulk replay (synthetic voices, kept apart from the figures above)</b><p className="small">{d.replay.totalCalls} model calls · {usd(d.replay.totalCostUsd)} total{d.replay.steps.map((s: any) => ` · ${NAME[s.step]}: ${s.calls} calls, model p50 ${ms(s.llmP50)}, p95 ${ms(s.llmP95)}, avg ${usd(s.avgCostUsd)}`)}</p></div>}
    <h3>Recent calls (click for detail)</h3>
    <div className="card scroll"><table><thead><tr><th>When</th><th>Step</th><th>Model · region</th><th>Latency</th><th>Tokens in / out</th><th>Cost</th></tr></thead>
      <tbody>{d.recent.map((r: any, i: number) => <tr key={i} onClick={() => setSel(i)} className={sel === i ? "sel" : ""}><td>{ago(r.createdAt)}{r.synthetic && " · replay"}</td><td>{NAME[r.step]}{!r.ok && " (failed)"}</td><td>{r.model} · {r.region}</td><td>{ms(r.llmLatencyMs)}</td><td>{r.inputTokens} / {r.outputTokens + r.thoughtTokens}</td><td>{usd(r.costUsd)}</td></tr>)}</tbody></table></div>
    {m && <pre className="card">{JSON.stringify(m, null, 2)}</pre>}
  </>);
}
