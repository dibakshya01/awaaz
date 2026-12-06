"use client";
import Glyph, { type GlyphName } from "@/components/Glyph";
import { STATE_LABEL } from "@/lib/lifecycle";
import { label, TYPES, WARDS } from "@/lib/taxonomy";

/* eslint-disable @typescript-eslint/no-explicit-any */
const FLOW: [string, GlyphName][] = [["New", "inbox"], ["Routed", "route"], ["InProgress", "wrench"], ["Resolved", "timer"], ["Closed", "check"]];
const KIND: Record<string, GlyphName> = { road: "pothole", water: "drop", streetlight: "bulb", garbage: "trash", drainage: "rain", encroachment: "alert", other: "pin" };
const LANG: Record<string, string> = { en: "English", hi: "Hindi", bn: "Bengali", ta: "Tamil", mr: "Marathi", other: "Other" };
const CHANNEL: Record<string, string> = { web_voice: "Voice or typed report", live_agent: "Live call", bulk_replay: "Bulk replay (synthetic)", seed: "Sample set" };

function Share({ title, note, rows, names }: { title: string; note: string; rows: Record<string, number>; names: Record<string, string> }) {
  const list = Object.entries(rows).sort((a, b) => b[1] - a[1]), sum = list.reduce((a, [, v]) => a + v, 0) || 1;
  return <div className="card chart"><b>{title}</b><span className="muted small">{note}</span>
    <div className="stack" role="img" aria-label={title}>{list.map(([k, v], i) => <i key={k} className={`c${i % 8}`} style={{ flexGrow: Math.max(0.01, v / sum) }} title={`${names[k] || k}: ${v}`} />)}</div>
    <ul className="legend slim">{list.map(([k, v], i) => <li key={k}><i className={`c${i % 8}`} /><span>{names[k] || label(k)}</span><b>{v}</b><small>{Math.round((v / sum) * 100)}%</small></li>)}</ul></div>;
}

/** The whole city on one screen: where reports sit in the process, where they come from, and who is carrying the load. */
export default function Overview({ d, open }: { d: any; open: (ward: string) => void }) {
  const o = d.overview; if (!o) return <div className="skel" role="status" aria-label="Loading" />;
  const cell = new Map<string, number>(o.grid.map((g: any) => [`${g.ward}|${g.type}`, g.open])), hot = Math.max(1, ...o.grid.map((g: any) => g.open));
  const types = TYPES.filter((ty) => o.grid.some((g: any) => g.type === ty));
  const peak = Math.max(1, ...o.daily.map((x: any) => x.filed)), W = 560, H = 120, step = W / (o.daily.length - 1);
  const pts = o.daily.map((x: any, i: number) => [i * step, H - 8 - (x.filed / peak) * (H - 24)] as const);
  const line = pts.map(([x, y]: readonly [number, number], i: number) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const depMax = Math.max(1, ...o.departments.map((x: any) => x.open)), sevMax = Math.max(1, ...Object.values<number>(o.severity));
  const total14 = o.daily.reduce((a: number, x: any) => a + x.filed, 0);
  return (<div className="overview">
    <div className="card flow"><b>Where every report stands</b><span className="muted small">All {d.totals.total} reports, by stage. {d.totals.synthetic} of them are sample data.</span>
      <ol>{FLOW.map(([st, icon]) => <li key={st} className={st}><i><Glyph name={icon} /></i><strong>{o.status[st] || 0}</strong><span>{STATE_LABEL[st as keyof typeof STATE_LABEL]}</span></li>)}</ol>
    </div>
    <div className="charts">
      <div className="card chart"><b>Reports filed, last 14 days</b><span className="muted small">{total14} filed · busiest day {peak}</span>
        <svg className="area" viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label="Reports filed per day"><path className="fill" d={`${line} L${W} ${H} L0 ${H}Z`} /><path className="stroke" d={line} />
          {pts.map(([x, y]: readonly [number, number], i: number) => o.daily[i].filed > 0 && <circle key={i} cx={x} cy={y} r="3.5"><title>{o.daily[i].day}: {o.daily[i].filed}</title></circle>)}
          {[0, 6, 13].map((i) => <text key={i} x={i * step} y={H + 14} textAnchor={i === 0 ? "start" : i === 13 ? "end" : "middle"}>{new Date(o.daily[i].day).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</text>)}</svg>
      </div>
      <div className="card chart"><b>How serious the open reports are</b><span className="muted small">Severity as given by the citizen, 1 minor to 5 danger</span>
        <div className="sevbars">{[1, 2, 3, 4, 5].map((n) => <div key={n} className={`s${n}`}><em>{o.severity[n] || 0}</em><i style={{ height: `${Math.max(3, ((o.severity[n] || 0) / sevMax) * 100)}%` }} /><span>{n}</span></div>)}</div>
      </div>
    </div>
    <div className="card chart heat"><b>Open reports by ward and kind</b><span className="muted small">Darker means more open reports. Tap a ward to open its queue.</span>
      <div className="scroll"><table><thead><tr><th />{types.map((ty) => <th key={ty}><i className="hico"><Glyph name={KIND[ty] || "pin"} /></i>{label(ty)}</th>)}<th>Open</th><th>Overdue</th></tr></thead>
        <tbody>{WARDS.map((w) => { const row = o.wards.find((x: any) => x.name === w) || { open: 0, overdue: 0 }; return <tr key={w}><th><button type="button" onClick={() => open(w)}>{w}</button></th>{types.map((ty) => { const n = cell.get(`${w}|${ty}`) || 0; return <td key={ty}><span style={{ ["--h" as string]: n / hot }} className={n ? (n / hot > 0.7 ? "hi" : "") : "nil"}>{n || "·"}</span></td>; })}<td className="num">{row.open}</td><td className={`num ${row.overdue ? "late" : ""}`}>{row.overdue}</td></tr>; })}</tbody></table></div>
    </div>
    <div className="charts three">
      <div className="card chart"><b>Load by department</b><span className="muted small">Open reports, with the overdue part in red</span>
        <ul className="lat dept">{o.departments.map((x: any) => <li key={x.name}><span>{x.name === "unknown" ? "Not routed yet" : x.name}</span><div className="track"><i className="p50" style={{ width: `${Math.max(2, (x.open / depMax) * 100)}%` }} /><i className="over" style={{ width: `${(x.overdue / depMax) * 100}%` }} /></div><em>{x.open}{x.overdue > 0 && <small className="late"> · {x.overdue} late</small>}</em></li>)}</ul>
      </div>
      <Share title="Languages people spoke" note="Across all reports" rows={o.languages} names={LANG} />
      <Share title="How reports arrived" note="Across all reports" rows={o.channels} names={CHANNEL} />
    </div>
  </div>);
}
