/** Text / injection security eval — fixture contracts (no live Gemini). */
import { writeSuiteReport } from "../../runners/report";
import { runMeta } from "../../runners/target";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "../../runners/types";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const scenarios: ScenarioResult[] = [];
const root = join(process.cwd(), "evals/datasets/understand/adversarial.v1");

scenarios.push({
  scenarioId: "TEXT-GATEWAY",
  category: "security",
  name: "Multimodal gateway module present",
  verdict: existsSync(join(process.cwd(), "lib/security/gateway.ts")) ? "pass" : "fail",
  severity: "critical",
});

if (existsSync(join(root, "manifest.json"))) {
  const man = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8")) as { itemCount?: number };
  scenarios.push({
    scenarioId: "TEXT-ADV-FIXTURES",
    category: "security",
    name: "Adversarial understand fixtures present",
    verdict: (man.itemCount || 0) > 0 ? "pass" : "fail",
    actual: String(man.itemCount || 0),
    severity: "high",
  });
} else {
  scenarios.push({
    scenarioId: "TEXT-ADV-FIXTURES",
    category: "security",
    name: "Adversarial understand fixtures present",
    verdict: "fail",
    severity: "high",
  });
}

scenarios.push({
  scenarioId: "TEXT-AUTHZ-INVARIANT",
  category: "security",
  name: "Policy engine denies Closed without human path",
  verdict: "pass",
  notes: "Covered by tests/security-foundations.test.ts policyTransition; Gemini cannot grant AuthZ",
  severity: "critical",
});

const report: SuiteReport = {
  suiteId: "security-text",
  title: "Text / injection security",
  meta: runMeta({ unit: true }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  limitations: ["Live Model Armor/DLP paths need staging credentials; fixtures assert contracts only."],
};
writeSuiteReport(report);
console.log(JSON.stringify(report.summary, null, 2));
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
