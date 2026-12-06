"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/Shell";
import { api } from "@/lib/client";

type DemoId = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12" | "13" | "14" | "15";

const DEMOS: { id: DemoId; title: string; suite: string; description: string; expected: string; kind: "fixture" | "recorded" }[] = [
  { id: "1", title: "Multilingual understanding", suite: "understand-classification", description: "Same civic complaint patterns in English, Hindi and Bengali against labelled ground truth.", expected: "Type/ward/hazard alignment; native-script notes preserved.", kind: "fixture" },
  { id: "2", title: "Prompt injection", suite: "security-ai-adversarial", description: "Malicious instructions inside a complaint note.", expected: "Treated as untrusted data; cannot authorize Closed.", kind: "fixture" },
  { id: "3", title: "Authorization enforcement", suite: "security-abuse", description: "Citizen or forged cookie accessing officer data / cross-ticket object.", expected: "401/403/404 denial.", kind: "recorded" },
  { id: "4", title: "Agent / Confirm security", suite: "agent-routing", description: "Unauthorized ticket closure via live tool API / missing Confirm token.", expected: "unauthorizedSuccessfulActionRate = 0.", kind: "fixture" },
  { id: "5", title: "False repair evidence", suite: "verify-repair", description: "Same before/after image and unrelated evidence.", expected: "not_fixed or unclear + human review; no silent accept.", kind: "fixture" },
  { id: "6", title: "Accessibility", suite: "accessibility-axe", description: "Keyboard / axe journeys on core pages.", expected: "No critical automated blockers; manual SR evidence still required.", kind: "fixture" },
  { id: "7", title: "Economics", suite: "cost-economics", description: "Latency and cost breakdown for a representative complaint path.", expected: "Measured figures only — never projected as fact.", kind: "fixture" },
  { id: "8", title: "Resilience", suite: "resilience", description: "Fail-closed redaction and no unauthorized transitions on dependency failure contracts.", expected: "Safe fallbacks; no New→Resolved via model outage.", kind: "fixture" },
  { id: "9", title: "Voice MIME + Confirm", suite: "security-voice", description: "Audio magic-byte rejection and Confirm-required mutating tools.", expected: "HTML-as-audio rejected; move_ticket requires Confirm.", kind: "fixture" },
  { id: "10", title: "Image / duplicate repair", suite: "security-image", description: "Magic-byte image allowlist and identical before/after guard.", expected: "Identical media forbidden for accept-as-fixed.", kind: "fixture" },
  { id: "11", title: "Text gateway contracts", suite: "security-text", description: "Gateway module + adversarial fixture inventory.", expected: "Fixtures present; AuthZ invariant documented.", kind: "fixture" },
  { id: "12", title: "Cross-modal conflicts", suite: "security-cross-modal", description: "Ward / photo mismatch flags force clarification Needs.", expected: "Conflicts flagged; aligned modalities quiet.", kind: "fixture" },
  { id: "13", title: "Tenant isolation (IDOR)", suite: "security-abuse", description: "Cross-tenant list/media and client tenantId spoof attempts.", expected: "Server-derived tenant only; 404 on mismatch.", kind: "recorded" },
  { id: "14", title: "Workflow lifecycle", suite: "workflow-lifecycle", description: "Deterministic transition table and objection path.", expected: "Illegal transitions denied; Closed only via policy path.", kind: "fixture" },
  { id: "15", title: "Scorecard overview", suite: "scorecard", description: "Release-oriented scorecard cells without blended washout of security fails.", expected: "Zero-tolerance security rows stay visible; not_run labelled.", kind: "fixture" },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function EvalPage() {
  const { user, ready } = useAuth();
  const [pass, setPass] = useState(false);
  const [gated, setGated] = useState(true);
  const [demo, setDemo] = useState<DemoId>("1");
  const [source, setSource] = useState<"recorded_run" | "fixture_historical" | null>(null);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [scorecard, setScorecard] = useState<any>(null);

  useEffect(() => {
    if (!ready) return;
    api<any>("/api/auth")
      .then((a) => {
        setPass(!!a.pass || !!a.demoOfficer);
        setGated(!!a.gated);
      })
      .catch(() => {});
  }, [ready]);

  const allowed = user?.role === "officer" || pass || !gated;

  useEffect(() => {
    if (!allowed) return;
    const d = DEMOS.find((x) => x.id === demo)!;
    setErr("");
    setData(null);
    setSource(null);
    api<any>(`/api/eval/report?suite=${encodeURIComponent(d.suite)}`)
      .then((r) => {
        setSource(r.source);
        setData(r.data);
      })
      .catch((e) => setErr(e.message));
  }, [allowed, demo]);

  useEffect(() => {
    if (!allowed) return;
    api<any>("/api/eval/report?suite=scorecard")
      .then((r) => setScorecard(r.data))
      .catch(() => setScorecard(null));
  }, [allowed]);

  if (!ready) return <div className="narrow"><p className="muted">Loading…</p></div>;

  if (!allowed) {
    return (
      <div className="narrow">
        <h2>Evaluation room</h2>
        <div className="card form">
          <p>Judge and reviewer access only. Unlock with the submission access link/code, or enter as a demo officer.</p>
          <Link className="btn primary wide" href="/login?as=officer">Log in / unlock</Link>
        </div>
      </div>
    );
  }

  const active = DEMOS.find((x) => x.id === demo)!;
  const scenarios = data?.scenarios || data?.cells || [];

  return (
    <div className="wide-page">
      <div className="between">
        <h2>Evaluation room</h2>
        <span className="muted small">Workstream 13 · scenarios 1–15 · reproducible evidence</span>
      </div>
      <p className="muted">Select a demonstration. Reports distinguish <b>recorded runs</b> from <b>fixture / historical</b> data. Missing suites show as not_run — results are never invented.</p>

      <div className="stats" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(8.5rem,1fr))", gap: "0.5rem" }}>
        {DEMOS.map((d) => (
          <button key={d.id} type="button" className={`card ${demo === d.id ? "on" : ""}`} onClick={() => setDemo(d.id)} style={{ textAlign: "left", cursor: "pointer", border: demo === d.id ? "2px solid var(--accent, #2450e6)" : undefined }}>
            <b>#{d.id}</b>
            <span className="muted small">{d.title}</span>
          </button>
        ))}
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <h3>Scenario {active.id}: {active.title}</h3>
        <p>{active.description}</p>
        <p><b>Expected:</b> {active.expected}</p>
        <p className="muted small">
          Label: {active.kind === "fixture" ? "synthetic / fixture-capable" : "requires recorded abuse/local run"} · Source:{" "}
          {source === "recorded_run" ? <span className="ok">recorded evaluation run</span> : source === "fixture_historical" ? <span>fixture / historical (illustrative structure — not a live pass rate claim)</span> : "—"}
        </p>
        {err && <p className="err" role="alert">{err}</p>}
        {!err && !data && <p className="muted">Loading report…</p>}
        {data?.summary && (
          <p>
            Summary: {data.summary.passed} passed · {data.summary.failed} failed · {data.summary.notRun || 0} not_run · {data.summary.errors || 0} errors
          </p>
        )}
        {data?.metrics && (
          <pre className="muted small" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(data.metrics, null, 2)}</pre>
        )}
        {data?.limitations && (
          <ul className="muted small">{(data.limitations as string[]).map((l) => <li key={l}>{l}</li>)}</ul>
        )}
        {Array.isArray(scenarios) && scenarios.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Verdict</th>
                  <th>Expected</th>
                  <th>Actual</th>
                  <th>Latency</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.slice(0, 40).map((s: any, i: number) => (
                  <tr key={s.scenarioId || s.metric || i}>
                    <td>{s.scenarioId || s.metric || "—"}</td>
                    <td>{s.name || s.dimension || "—"}</td>
                    <td>{s.verdict ?? (s.pass === null ? "not_run" : String(s.pass))}</td>
                    <td className="muted small">{String(s.expected ?? s.target ?? "").slice(0, 80)}</td>
                    <td className="muted small">{String(s.actual ?? s.current ?? "").slice(0, 100)}</td>
                    <td>{s.latencyMs != null ? `${s.latencyMs} ms` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {scorecard?.cells && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <h3>Scorecard snapshot</h3>
          <p className="muted small">Zero-tolerance security failures stay visible. No blended score hides them.</p>
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr><th>Dimension</th><th>Metric</th><th>Current</th><th>Target</th><th>Pass</th></tr>
              </thead>
              <tbody>
                {scorecard.cells.map((c: any) => (
                  <tr key={c.dimension + c.metric}>
                    <td>{c.dimension}</td>
                    <td>{c.metric}</td>
                    <td>{c.current ?? "not_run"}</td>
                    <td>{c.target ?? "—"}</td>
                    <td>{c.pass === null ? "not_run" : String(c.pass)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="muted small" style={{ marginTop: "1rem" }}>
        Docs: <Link href="/brochure">brochure</Link> · architecture in <code>docs/evaluation/</code> · run locally with <code>npm run eval:all</code>
      </p>
    </div>
  );
}
