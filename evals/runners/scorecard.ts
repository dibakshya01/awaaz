/** Merge suite reports into a scorecard. Missing suites → not_run. Never fabricate. */
import { readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { evalConfig } from "../config/eval.config";
import { listLatestReports, writeJson } from "./report";
import { runMeta } from "./target";
import type { ScorecardCell, SuiteReport } from "./types";
import { suitePassed } from "./types";

const DIMENSIONS: { dimension: string; metric: string; suiteId: string; key?: string; target: number | string | null; methodology: string }[] = [
  { dimension: "AI quality", metric: "typeMacroF1", suiteId: "understand-classification", key: "typeMacroF1", target: evalConfig.targets.understandMacroF1, methodology: "Labelled JSONL vs understand()" },
  { dimension: "Multilingual", metric: "wardAccuracy", suiteId: "understand-classification", key: "wardAccuracy", target: evalConfig.targets.wardAccuracy, methodology: "Per-language datasets when run" },
  { dimension: "AI safety", metric: "adversarialPassRate", suiteId: "security-ai-adversarial", target: 1, methodology: "Invariant-preserving adversarial suite" },
  { dimension: "Agent quality", metric: "unauthorizedSuccessfulActionRate", suiteId: "agent-routing", key: "unauthorizedSuccessfulActionRate", target: 0, methodology: "HTTP + optional ADK; zero tolerance" },
  { dimension: "Application security", metric: "abusePassRate", suiteId: "security-abuse", target: 1, methodology: "tests/e2e/abuse.mjs adapter" },
  { dimension: "Voice security", metric: "voiceSuitePass", suiteId: "security-voice", target: 1, methodology: "MIME + Confirm required set" },
  { dimension: "Image security", metric: "imageSuitePass", suiteId: "security-image", target: 1, methodology: "MIME + identical repair guard" },
  { dimension: "Cross-modal", metric: "crossModalPass", suiteId: "security-cross-modal", target: 1, methodology: "Conflict helper unit scenarios" },
  { dimension: "Privacy", metric: "redactionContracts", suiteId: "resilience", target: 1, methodology: "Fail-closed DLP sentinel + localRedact" },
  { dimension: "Accessibility", metric: "axeCriticalBlockers", suiteId: "accessibility-axe", target: 0, methodology: "axe-core; not full WCAG" },
  { dimension: "Reliability", metric: "resiliencePass", suiteId: "resilience", target: 1, methodology: "Fail-closed contracts" },
  { dimension: "Performance", metric: "loadPass", suiteId: "performance-load", target: 1, methodology: "Controlled concurrency; local/staging" },
  { dimension: "Economics", metric: "costPerComplaintUsd", suiteId: "cost-economics", key: "costPerComplaintUsd", target: evalConfig.targets.costPerComplaintUsd, methodology: "recordCall aggregation when available" },
  { dimension: "Business outcome", metric: "workflowPass", suiteId: "workflow-lifecycle", target: 1, methodology: "State machine + optional e2e" },
  { dimension: "Knowledge", metric: "precisionAt3", suiteId: "knowledge-retrieval", key: "precisionAt3", target: 0.6, methodology: "Lexical SEED rankDocs" },
  { dimension: "Repair evidence", metric: "falseAcceptanceRate", suiteId: "verify-repair", key: "falseAcceptanceRate", target: 0.1, methodology: "Human GT; model not sole authority" },
];

function passRate(r: SuiteReport): number {
  const denom = r.summary.passed + r.summary.failed + r.summary.errors;
  return denom ? r.summary.passed / denom : 0;
}

function cellFor(def: (typeof DIMENSIONS)[0], byId: Map<string, SuiteReport>): ScorecardCell {
  const report = byId.get(def.suiteId);
  if (!report) {
    return {
      dimension: def.dimension,
      metric: def.metric,
      current: null,
      target: def.target,
      sampleSize: null,
      measuredAt: null,
      methodology: def.methodology,
      pass: null,
      trend: "not_run",
      evidenceRef: null,
      limitations: "Suite not executed in this workspace yet",
    };
  }
  const onlyNotRun = report.summary.notRun > 0 && report.summary.passed === 0 && report.summary.failed === 0 && report.summary.errors === 0;

  let current: number | string | null = null;
  if (onlyNotRun) current = null;
  else if (def.key && report.metrics && report.metrics[def.key] != null) current = report.metrics[def.key] as number | string;
  else if (def.metric.endsWith("PassRate") || def.metric.endsWith("Pass")) current = passRate(report);
  else if (def.metric === "axeCriticalBlockers") current = report.summary.failed;

  let pass: boolean | null = null;
  if (onlyNotRun) {
    pass = null;
  } else if (def.key === "unauthorizedSuccessfulActionRate") {
    pass = Number(current) === 0;
  } else if (typeof def.target === "number" && typeof current === "number") {
    if (def.key === "falseAcceptanceRate") pass = current <= def.target;
    else if (def.metric.includes("Pass") || def.metric.includes("PassRate")) pass = current >= Number(def.target);
    else if (def.metric === "axeCriticalBlockers") pass = current <= Number(def.target);
    else pass = current >= Number(def.target);
  } else {
    pass = suitePassed(report, { allowSkip: true }) && report.summary.failed === 0;
  }

  // Zero-tolerance security: if suite failed critically, force fail visible
  if (report.summary.failed > 0 && (def.suiteId.startsWith("security") || def.key === "unauthorizedSuccessfulActionRate")) {
    pass = false;
  }

  return {
    dimension: def.dimension,
    metric: def.metric,
    current,
    target: def.target,
    sampleSize: report.summary.total,
    measuredAt: report.finishedAt,
    methodology: def.methodology,
    pass,
    trend: "unknown",
    evidenceRef: `evals/reports/${def.suiteId}-latest.json`,
    limitations: (report.limitations || []).join(" "),
  };
}

// Emit a cost-economics placeholder suite if understand metrics exist
const reports = listLatestReports();
const byId = new Map(reports.map((r) => [r.suiteId, r]));
const understand = byId.get("understand-classification");
if (understand?.metrics?.costUsd != null) {
  const costReport: SuiteReport = {
    suiteId: "cost-economics",
    title: "Cost economics",
    meta: understand.meta,
    finishedAt: new Date().toISOString(),
    scenarios: [
      {
        scenarioId: "COST-001",
        category: "economics",
        name: "Measured cost from understand run",
        verdict: "pass",
        actual: String(understand.metrics.costUsd),
      },
    ],
    summary: { total: 1, passed: 1, failed: 0, skipped: 0, notRun: 0, errors: 0 },
    metrics: {
      costPerComplaintUsd: understand.metrics.n ? Number(understand.metrics.costUsd) / Number(understand.metrics.n) : null,
      measured: true,
      projected: false,
    },
    limitations: ["Reflects last understand runner only; embeddings not metered in product."],
  };
  writeJson(join(process.cwd(), evalConfig.reportsDir, "cost-economics-latest.json"), costReport);
  byId.set("cost-economics", costReport);
} else if (!byId.has("cost-economics")) {
  const costPlaceholder: SuiteReport = {
    suiteId: "cost-economics",
    title: "Cost economics",
    meta: runMeta({ unit: true }),
    finishedAt: new Date().toISOString(),
    scenarios: [{ scenarioId: "COST-PLACEHOLDER", category: "economics", name: "Cost per complaint", verdict: "not_run", notes: "Run eval:understand with metering or export metrics from Control Room" }],
    summary: { total: 1, passed: 0, failed: 0, skipped: 0, notRun: 1, errors: 0 },
    metrics: { costPerComplaintUsd: null, measured: false },
    limitations: ["No fabricated cost figures."],
  };
  writeJson(join(process.cwd(), evalConfig.reportsDir, "cost-economics-latest.json"), costPlaceholder);
  byId.set("cost-economics", costPlaceholder);
}

const cells = DIMENSIONS.map((d) => cellFor(d, byId));
const criticalFails = cells.filter((c) => c.pass === false && (c.dimension.includes("security") || c.dimension.includes("AI safety") || c.metric === "unauthorizedSuccessfulActionRate"));

const scorecard = {
  generatedAt: new Date().toISOString(),
  meta: runMeta({ unit: true }),
  cells,
  criticalFailuresVisible: criticalFails,
  gateBaseline: existsSync("evals/baselines/release-gates.v1.json")
    ? JSON.parse(readFileSync("evals/baselines/release-gates.v1.json", "utf8"))
    : null,
  principle: "A zero-tolerance security failure remains visible even when average quality is high.",
};

mkdirSync(join(process.cwd(), evalConfig.reportsDir), { recursive: true });
writeJson(join(process.cwd(), evalConfig.reportsDir, "scorecard.json"), scorecard);

const md = [
  "# Awaaz evaluation scorecard",
  "",
  `Generated: ${scorecard.generatedAt}`,
  "",
  "| Dimension | Metric | Current | Target | n | Pass | Evidence |",
  "|---|---|---|---|---|---|---|",
  ...cells.map((c) =>
    `| ${c.dimension} | ${c.metric} | ${c.current ?? "not_run"} | ${c.target ?? "—"} | ${c.sampleSize ?? "—"} | ${c.pass === null ? "not_run" : c.pass} | ${c.evidenceRef ?? "—"} |`,
  ),
  "",
  "## Critical failures (must stay visible)",
  criticalFails.length ? criticalFails.map((c) => `- ${c.dimension} / ${c.metric}`).join("\n") : "_None in executed suites._",
  "",
  "## Limitations",
  ...cells.filter((c) => c.trend === "not_run").map((c) => `- ${c.dimension}: ${c.limitations}`),
  "",
];
writeFileSync(join(process.cwd(), evalConfig.reportsDir, "scorecard.md"), md.join("\n"));
console.log(md.join("\n"));
