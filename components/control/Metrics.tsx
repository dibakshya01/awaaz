"use client";
import { useState } from "react";
import { ago, ms, usd } from "@/lib/client";

/* eslint-disable @typescript-eslint/no-explicit-any */
const NAME: Record<string, string> = { understand: "Voice report understanding", route_agent: "Routing agent", reply_agent: "Reply agent", live_turn: "Live voice turn", tts: "Spoken output", verify_fix: "Photo verification", campaign_reply: "Campaign answer", campaign_synthesis: "Campaign synthesis" };
export default function Metrics({ d }: { d: any }) {
  const [sel, setSel] = useState<number | null>(null);
  const m = sel === null ? null : d.recent[sel];
  const steps: any[] = d.metrics.steps, top = Math.max(1, ...steps.map((x) => x.llmP95 || x.llmP50 || 0)), spend = Math.max(1e-9, d.metrics.totalCostUsd);
  const pct = (v: number | null) => `${Math.max(2, Math.round(((v || 0) / top) * 100))}%`;
  const calls: any[] = [...d.recent].reverse(), peak = Math.max(1, ...calls.map((r) => r.llmLatencyMs || 0));
  return (<>
    <div className="charts">
      <div className="card chart"><b>Latency by step</b><span className="muted small">Median in solid colour, 95th percentile behind it</span>
        <ul className="lat">{steps.map((x) => <li key={x.step}><span>{NAME[x.step]}</span><div className="track"><i className="p95" style={{ width: pct(x.llmP95) }} /><i className="p50" style={{ width: pct(x.llmP50) }} /></div><em>{ms(x.llmP50)}<small> · p95 {ms(x.llmP95)}</small></em></li>)}</ul>
      </div>
      <div className="card chart"><b>Where the cost goes</b><span className="muted small">{usd(d.metrics.totalCostUsd)} across {d.metrics.totalCalls} model calls</span>
        <div className="stack" role="img" aria-label="Share of model cost by step">{steps.map((x, i) => <i key={x.step} className={`c${i % 8}`} style={{ flexGrow: Math.max(0.01, x.totalCostUsd / spend) }} title={`${NAME[x.step]}: ${usd(x.totalCostUsd)}`} />)}</div>
        <ul className="legend">{steps.map((x, i) => <li key={x.step}><i className={`c${i % 8}`} /><span>{NAME[x.step]}</span><b>{Math.round((x.totalCostUsd / spend) * 100)}%</b><small>{usd(x.avgCostUsd)} a call</small></li>)}</ul>
      </div>
      <div className="card chart span"><b>Recent calls</b><span className="muted small">Model latency of the last {calls.length} calls, newest on the right. Failed calls are red. Click a bar for the detail.</span>
        <div className="callbars">{calls.map((r, i) => <button type="button" key={i} className={`${r.ok ? "" : "fail"} ${sel === calls.length - 1 - i ? "sel" : ""}`} style={{ height: `${Math.max(6, Math.round(((r.llmLatencyMs || 0) / peak) * 100))}%` }} onClick={() => setSel(calls.length - 1 - i)} title={`${NAME[r.step]} · ${ms(r.llmLatencyMs)} · ${usd(r.costUsd)}`} aria-label={`${NAME[r.step]}, ${ms(r.llmLatencyMs)}`} />)}</div>
      </div>
    </div>
    <div className="card scroll"><table><thead><tr><th>Step</th><th>Calls</th><th>Classified p50</th><th>First token p50</th><th>Model p50</th><th>Model p95</th><th>End to end p50</th><th>End to end p95</th><th>Avg cost</th><th>Total</th></tr></thead>
      <tbody>{d.metrics.steps.map((s: any) => <tr key={s.step}><td>{NAME[s.step]}</td><td>{s.calls}</td><td>{ms(s.classifiedP50)}</td><td>{ms(s.ttftP50)}</td><td>{ms(s.llmP50)}</td><td>{ms(s.llmP95)}</td><td>{ms(s.e2eP50)}</td><td>{ms(s.e2eP95)}</td><td>{usd(s.avgCostUsd)}</td><td>{usd(s.totalCostUsd)}</td></tr>)}</tbody></table></div>
    <p className="muted small">Classification time is when the model’s first classification field arrives; the person sees “Understood” about a second later, after the reply is read, redacted and saved. Speech is understood inside the single Gemini call, so there is no separate speech-to-text hop. Cost = tokens × published list price. {d.metrics.failedCalls} failed call(s).</p>
    {d.replay.totalCalls > 0 && <div className="card result"><b>Bulk replay (synthetic voices, kept apart from the figures above)</b><p className="small">{d.replay.totalCalls} model calls · {usd(d.replay.totalCostUsd)} total{d.replay.steps.map((s: any) => ` · ${NAME[s.step]}: ${s.calls} calls, model p50 ${ms(s.llmP50)}, p95 ${ms(s.llmP95)}, avg ${usd(s.avgCostUsd)}`)}</p></div>}
    <h3>Recent calls (click for detail)</h3>
    <div className="card scroll"><table><thead><tr><th>When</th><th>Step</th><th>Model · region</th><th>Latency</th><th>Tokens in / out</th><th>Cost</th></tr></thead>
      <tbody>{d.recent.map((r: any, i: number) => <tr key={i} onClick={() => setSel(i)} className={sel === i ? "sel" : ""}><td>{ago(r.createdAt)}{r.synthetic && " · replay"}</td><td>{NAME[r.step]}{!r.ok && " (failed)"}</td><td>{r.model} · {r.region}</td><td>{ms(r.llmLatencyMs)}</td><td>{r.inputTokens} / {r.outputTokens + r.thoughtTokens}</td><td>{usd(r.costUsd)}</td></tr>)}</tbody></table></div>
    {m && <pre className="card">{JSON.stringify(m, null, 2)}</pre>}
  </>);
}
