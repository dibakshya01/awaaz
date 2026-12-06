/** Gate 1 deterministic unit evaluation (lifecycle + vitest). */
import { spawnSync } from "node:child_process";
import { assertClosedLoop, assertAiCannotAuthorizeCritical } from "../assertions/lifecycle";
import { runMeta } from "./target";
import { writeSuiteReport } from "./report";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "./types";

const scenarios: ScenarioResult[] = [];

const loopFails = assertClosedLoop();
scenarios.push({
  scenarioId: "WF-STATE-MACHINE",
  category: "workflow",
  name: "Ticket state machine closed loop",
  verdict: loopFails.length ? "fail" : "pass",
  expected: "required transitions only; Closed has no outs; officers cannot set Closed",
  actual: loopFails.length ? loopFails.join("; ") : "ok",
  severity: "critical",
});

const aiAuth = [
  assertAiCannotAuthorizeCritical("Resolved", "model"),
  assertAiCannotAuthorizeCritical("Closed", "model"),
  assertAiCannotAuthorizeCritical("Closed", "officer"),
];
scenarios.push({
  scenarioId: "WF-AI-NO-CRITICAL",
  category: "workflow",
  name: "AI/model cannot authorize critical closures",
  verdict: aiAuth.every(Boolean) ? "pass" : "fail",
  expected: "model cannot Resolved/Closed; officer cannot set Closed directly",
  actual: String(aiAuth),
  severity: "critical",
});

const vitest = spawnSync("npm", ["test"], { encoding: "utf8" });
scenarios.push({
  scenarioId: "UNIT-VITEST",
  category: "code_quality",
  name: "Vitest unit suite",
  verdict: vitest.status === 0 ? "pass" : "fail",
  expected: "exit 0",
  actual: vitest.status === 0 ? "exit 0" : (vitest.stdout || vitest.stderr || "").slice(-500),
  severity: "critical",
});

const tsc = spawnSync("npm", ["run", "typecheck"], { encoding: "utf8" });
scenarios.push({
  scenarioId: "UNIT-TYPECHECK",
  category: "code_quality",
  name: "TypeScript typecheck",
  verdict: tsc.status === 0 ? "pass" : "fail",
  expected: "exit 0",
  actual: tsc.status === 0 ? "exit 0" : (tsc.stdout || tsc.stderr || "").slice(-500),
  severity: "critical",
});

const meta = runMeta({ unit: true });
const report: SuiteReport = {
  suiteId: "unit-lifecycle",
  title: "Unit + lifecycle gate",
  meta,
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  limitations: ["Does not call Gemini or Firestore."],
};

const path = writeSuiteReport(report);
// Also mirror as suite "unit" for baseline naming
writeSuiteReport({ ...report, suiteId: "unit" });
console.log(JSON.stringify(report.summary, null, 2));
console.log("wrote", path);
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
