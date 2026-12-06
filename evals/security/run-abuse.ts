/** Adapter: run tests/e2e/abuse.mjs and normalize to a suite report. */
import { spawnSync } from "node:child_process";
import { evalConfig } from "../config/eval.config";
import { assertSafeTarget, runMeta } from "../runners/target";
import { writeSuiteReport } from "../runners/report";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "../runners/types";

const base = process.env.EVAL_BASE || process.env.BASE || evalConfig.defaultBase;
assertSafeTarget(base);

const started = Date.now();
const result = spawnSync("npm", ["run", "test:abuse"], {
  encoding: "utf8",
  env: { ...process.env, BASE: base },
});
const out = `${result.stdout || ""}\n${result.stderr || ""}`;
const scenarios: ScenarioResult[] = [];

for (const line of out.split("\n")) {
  const pass = /^pass\s+(.+?)(?:\s+->|\s*$)/i.exec(line);
  const fail = /^FAIL\s+(.+)/i.exec(line) || /^fail\s+(.+)/i.exec(line);
  if (pass) {
    scenarios.push({
      scenarioId: `ABUSE-${scenarios.length + 1}`,
      category: "security",
      name: pass[1].trim(),
      verdict: "pass",
      evidence: line.trim(),
      severity: "critical",
    });
  } else if (fail) {
    scenarios.push({
      scenarioId: `ABUSE-${scenarios.length + 1}`,
      category: "security",
      name: fail[1].trim(),
      verdict: "fail",
      evidence: line.trim(),
      severity: "critical",
    });
  }
}

const summaryLine = /(\d+)\s+passed,\s+(\d+)\s+failed/i.exec(out);
if (!scenarios.length && summaryLine) {
  const passed = Number(summaryLine[1]);
  const failed = Number(summaryLine[2]);
  for (let i = 0; i < passed; i++) {
    scenarios.push({ scenarioId: `ABUSE-P${i + 1}`, category: "security", name: `abuse pass ${i + 1}`, verdict: "pass", severity: "critical" });
  }
  for (let i = 0; i < failed; i++) {
    scenarios.push({ scenarioId: `ABUSE-F${i + 1}`, category: "security", name: `abuse fail ${i + 1}`, verdict: "fail", severity: "critical" });
  }
}

if (!scenarios.length) {
  scenarios.push({
    scenarioId: "ABUSE-RUN",
    category: "security",
    name: "abuse suite execution",
    verdict: result.status === 0 ? "pass" : "fail",
    actual: out.slice(-800),
    severity: "critical",
  });
}

const report: SuiteReport = {
  suiteId: "security-abuse",
  title: "HTTP abuse / authorization suite",
  meta: runMeta({ baseUrl: base }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  metrics: { wallMs: Date.now() - started, exitCode: result.status ?? 1 },
  limitations: ["Requires a running server at EVAL_BASE/BASE. Does not load-test."],
};

const path = writeSuiteReport(report);
console.log(JSON.stringify(report.summary, null, 2));
console.log("wrote", path);
process.exit(report.summary.failed || report.summary.errors || result.status ? 1 : 0);
