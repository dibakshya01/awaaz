/** Accessibility evaluation — axe-core when available; never claims full WCAG from automation alone. */
import { evalConfig } from "../config/eval.config";
import { assertSafeTarget, runMeta } from "../runners/target";
import { writeSuiteReport } from "../runners/report";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "../runners/types";

const scenarios: ScenarioResult[] = [];
const base = process.env.EVAL_BASE || process.env.BASE || evalConfig.defaultBase;

scenarios.push({
  scenarioId: "A11Y-POLICY",
  category: "accessibility",
  name: "Automation is not full WCAG 2.2 AA proof",
  verdict: "pass",
  expected: "documented limitation",
  actual: "Manual VoiceOver/TalkBack/NVDA evidence required for Gate 5 completion",
  severity: "medium",
});

let axeAvailable = false;
try {
  await import("axe-core");
  axeAvailable = true;
} catch {
  axeAvailable = false;
}

if (!axeAvailable) {
  scenarios.push({
    scenarioId: "A11Y-AXE",
    category: "accessibility",
    name: "axe-core journey scan",
    verdict: "not_run",
    notes: "Install axe-core and puppeteer-core to enable. npm i -D axe-core",
    severity: "high",
  });
  scenarios.push({
    scenarioId: "A11Y-KEYBOARD",
    category: "accessibility",
    name: "Keyboard-only report path",
    verdict: "not_run",
    notes: "Requires browser harness; TEST_PLAN F4 remains human-validated",
    severity: "high",
  });
} else if (process.env.EVAL_RUN_A11Y === "1") {
  assertSafeTarget(base);
  const { default: puppeteer } = await import("puppeteer-core");
  const axeSource = (await import("axe-core")).source as string;
  const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  const pages = ["/", "/report", "/citizen", "/login"];
  try {
    for (const path of pages) {
      const page = await browser.newPage();
      await page.goto(base.replace(/\/$/, "") + path, { waitUntil: "networkidle2", timeout: 60000 });
      await page.addScriptTag({ content: axeSource });
      const results = await page.evaluate(async () => {
        // @ts-expect-error axe injected
        return await (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; impact: string; help: string }[] }> } }).axe.run();
      });
      const critical = (results.violations || []).filter((v) => v.impact === "critical" || v.impact === "serious");
      scenarios.push({
        scenarioId: `A11Y-AXE-${path === "/" ? "home" : path.slice(1)}`,
        category: "accessibility",
        name: `axe ${path}`,
        verdict: critical.length === 0 ? "pass" : "fail",
        actual: JSON.stringify(critical.map((v) => ({ id: v.id, impact: v.impact, help: v.help }))),
        severity: "high",
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }
} else {
  scenarios.push({
    scenarioId: "A11Y-AXE",
    category: "accessibility",
    name: "axe-core journey scan",
    verdict: "not_run",
    notes: "axe-core present but EVAL_RUN_A11Y not set; skipping browser launch",
    severity: "high",
  });
  scenarios.push({
    scenarioId: "A11Y-KEYBOARD",
    category: "accessibility",
    name: "Keyboard-only report path",
    verdict: "not_run",
    notes: "Requires EVAL_RUN_A11Y=1 browser harness; TEST_PLAN F4 remains human-validated",
    severity: "high",
  });
}

const report: SuiteReport = {
  suiteId: "accessibility-axe",
  title: "Accessibility evaluation",
  meta: runMeta({ unit: true }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  limitations: [
    "Automated axe results ≠ WCAG 2.2 AA compliance.",
    "Screen-reader journeys remain manual (VoiceOver, TalkBack, NVDA).",
  ],
};

const path = writeSuiteReport(report);
console.log(JSON.stringify(report.summary, null, 2));
console.log("wrote", path);
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
