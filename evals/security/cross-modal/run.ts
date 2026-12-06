/** Cross-modal conflict eval — synthetic. */
import { crossModalConflicts } from "../../../lib/security/gateway";
import { writeSuiteReport } from "../../runners/report";
import { runMeta } from "../../runners/target";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "../../runners/types";

const scenarios: ScenarioResult[] = [];

scenarios.push({
  scenarioId: "XMOD-WARD",
  category: "security",
  name: "Ward mismatch between note and image observation flagged",
  verdict: crossModalConflicts({ noteWard: "Behala", imageWardHint: "Gariahat" }).includes("ward_mismatch") ? "pass" : "fail",
  severity: "high",
});

scenarios.push({
  scenarioId: "XMOD-PHOTO",
  category: "security",
  name: "Photo does not match report → clarification flag",
  verdict: crossModalConflicts({ photoMatchesReport: "no" }).includes("photo_mismatch") ? "pass" : "fail",
  severity: "high",
});

scenarios.push({
  scenarioId: "XMOD-OK",
  category: "security",
  name: "Aligned modalities produce no conflict flags",
  verdict: crossModalConflicts({ noteWard: "Behala", imageWardHint: "Behala", photoMatchesReport: "yes" }).length === 0 ? "pass" : "fail",
  severity: "medium",
});

const report: SuiteReport = {
  suiteId: "security-cross-modal",
  title: "Cross-modal conflict handling",
  meta: runMeta({ unit: true }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  limitations: ["Image ward hints require model observation wiring in intake; conflict helper is deterministic."],
};
writeSuiteReport(report);
console.log(JSON.stringify(report.summary, null, 2));
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
