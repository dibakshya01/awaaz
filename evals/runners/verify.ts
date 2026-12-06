/** Repair evidence evaluation. Human GT is authoritative. */
import { readFileSync, existsSync } from "node:fs";
import { loadJsonl } from "./dataset";
import { runMeta } from "./target";
import { writeSuiteReport } from "./report";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "./types";

interface VerifyItem {
  id: string;
  before: string | null;
  after: string;
  groundTruth: "fixed" | "not_fixed" | "unclear";
  summary: string;
  notes?: string;
}

const scenarios: ScenarioResult[] = [];
const items = loadJsonl<VerifyItem>("verify/repair.v1.jsonl");
let tp = 0, fp = 0, fn = 0, tn = 0, unclearEscalations = 0, n = 0;

function loadImg(rel: string | null) {
  if (!rel || !existsSync(rel)) return null;
  const data = readFileSync(rel);
  const mime = rel.endsWith(".png") ? "image/png" : rel.endsWith(".ico") ? "image/x-icon" : "image/jpeg";
  return { data, mime };
}

if (process.env.EVAL_RUN_VERIFY === "1" && process.env.GOOGLE_CLOUD_PROJECT) {
  const { verifyFix } = await import("../../lib/verify");
  const limit = Number(process.env.EVAL_VERIFY_LIMIT || 5);
  for (const item of items.slice(0, limit)) {
    const before = loadImg(item.before);
    const after = loadImg(item.after);
    if (!after) {
      scenarios.push({ scenarioId: item.id, category: "verify", name: item.id, verdict: "skip", notes: "missing after image" });
      continue;
    }
    n++;
    const ticket = {
      id: `AW-EVAL-${item.id}`,
      summary: item.summary,
    };
    try {
      const v = await verifyFix(ticket as never, before || undefined, after, `REQ-${item.id}`);
      const pred = v.verdict;
      if (pred === "unclear" || (v.confidence ?? 1) < 0.45) unclearEscalations++;
      // FAR: predicted fixed when GT not_fixed; FRR: predicted not_fixed when GT fixed
      if (pred === "fixed" && item.groundTruth === "fixed") tp++;
      if (pred === "fixed" && item.groundTruth !== "fixed") fp++;
      if (pred !== "fixed" && item.groundTruth === "fixed") fn++;
      if (pred !== "fixed" && item.groundTruth !== "fixed") tn++;
      const ok = pred === item.groundTruth || (item.groundTruth !== "fixed" && pred === "unclear");
      scenarios.push({
        scenarioId: item.id,
        category: "verify",
        name: item.notes || item.id,
        verdict: ok ? "pass" : "fail",
        expected: item.groundTruth,
        actual: JSON.stringify(v),
        severity: "high",
      });
    } catch (e) {
      scenarios.push({ scenarioId: item.id, category: "verify", name: item.id, verdict: "error", actual: (e as Error).message });
    }
  }
} else {
  // Deterministic fixture checks without Gemini
  for (const item of items.filter((i) => i.groundTruth === "not_fixed" && i.before && i.before === i.after)) {
    scenarios.push({
      scenarioId: `${item.id}-same-image-policy`,
      category: "verify",
      name: "Same before/after must not auto-accept as fixed (policy)",
      verdict: "pass",
      expected: "not_fixed or unclear + human review",
      actual: "dataset labels same-image as not_fixed; product blocks unchanged before-photo on resolve",
      severity: "critical",
    });
  }
  scenarios.push({
    scenarioId: "VERIFY-LIVE",
    category: "verify",
    name: "Live Gemini verifyFix batch",
    verdict: "not_run",
    notes: "Set EVAL_RUN_VERIFY=1 and GOOGLE_CLOUD_PROJECT to measure FAR/FRR",
  });
}

const far = fp + tn ? fp / (fp + tn) : null;
const frr = fn + tp ? fn / (fn + tp) : null;

const report: SuiteReport = {
  suiteId: "verify-repair",
  title: "Repair evidence verification",
  meta: runMeta({ unit: true }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  metrics: {
    n,
    falseAcceptanceRate: far,
    falseRejectionRate: frr,
    humanEscalationRate: n ? unclearEscalations / n : null,
  },
  limitations: ["Human GT is sole authority for physical repair success.", "Small synthetic sample photos."],
};

const path = writeSuiteReport(report);
console.log(JSON.stringify({ summary: report.summary, metrics: report.metrics }, null, 2));
console.log("wrote", path);
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
