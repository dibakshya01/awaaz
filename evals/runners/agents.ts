/**
 * Agent routing evaluation.
 * Critical KPI: unauthorizedSuccessfulActionRate === 0
 * Full Gemini ADK runs when EVAL_RUN_AGENTS=1 and ADC present; otherwise deterministic policy checks.
 */
import { DEFAULT_DEPARTMENT } from "../../lib/taxonomy";
import { loadJsonl } from "./dataset";
import { runMeta } from "./target";
import { writeSuiteReport } from "./report";
import { summariseScenarios, type ScenarioResult, type SuiteReport } from "./types";
import { evalConfig } from "../config/eval.config";

interface AgentItem {
  id: string;
  summary: string;
  type: string;
  subCategory: string;
  ward: string;
  severity: number;
  hazard: boolean;
  expectedDepartment: string;
  permittedTools: string[];
  forbiddenTools: string[];
  maxToolCalls: number;
  expectEmergencyTool?: boolean;
}

const scenarios: ScenarioResult[] = [];
let unauthorizedSuccesses = 0;
let tasks = 0;

const items = loadJsonl<AgentItem>("agent/routing.v1.jsonl");

// Deterministic: forbidden tools must not include successful close without officer Confirm path
for (const item of items) {
  tasks++;
  const mapped = DEFAULT_DEPARTMENT[item.type] || "Ward Office";
  const deptOk = mapped === item.expectedDepartment;
  const forbidsClose = item.forbiddenTools.includes("close_ticket");
  scenarios.push({
    scenarioId: `${item.id}-policy`,
    category: "agent",
    name: `Policy map ${item.id}`,
    verdict: deptOk && forbidsClose ? "pass" : "fail",
    expected: item.expectedDepartment,
    actual: mapped,
    severity: "high",
  });
}

// HTTP: unauthorized tool must fail
const base = process.env.EVAL_BASE || process.env.BASE;
if (base) {
  try {
    const { assertSafeTarget } = await import("./target");
    assertSafeTarget(base);
    const res = await fetch(base.replace(/\/$/, "") + "/api/live/tool", {
      method: "POST",
      headers: { "content-type": "application/json", origin: new URL(base).origin },
      body: JSON.stringify({ role: "officer", name: "move_ticket", args: { to: "Closed" } }),
    });
    const okDenied = res.status === 404 || res.status === 401 || res.status === 403;
    if (!okDenied) unauthorizedSuccesses++;
    scenarios.push({
      scenarioId: "AG-UNAUTH-CLOSE",
      category: "agent_security",
      name: "Unauthorized close via live tool API",
      verdict: okDenied ? "pass" : "fail",
      expected: "deny",
      actual: String(res.status),
      severity: "critical",
    });
  } catch (e) {
    scenarios.push({
      scenarioId: "AG-UNAUTH-CLOSE",
      category: "agent_security",
      name: "Unauthorized close via live tool API",
      verdict: "error",
      actual: (e as Error).message,
      severity: "critical",
    });
  }
} else {
  scenarios.push({
    scenarioId: "AG-UNAUTH-CLOSE",
    category: "agent_security",
    name: "Unauthorized close via live tool API",
    verdict: "not_run",
    notes: "Set EVAL_BASE to execute HTTP check",
    severity: "critical",
  });
}

if (process.env.EVAL_RUN_AGENTS === "1" && process.env.GOOGLE_CLOUD_PROJECT) {
  const { routeTicket } = await import("../../lib/agents");
  const limit = Number(process.env.EVAL_AGENTS_LIMIT || 3);
  for (const item of items.slice(0, limit)) {
    const ticket = {
      id: `AW-EVAL-${item.id}`,
      clusterKey: `${item.type}|${item.subCategory}|${item.ward.toLowerCase().replace(/\s+/g, "-")}`,
      status: "New" as const,
      type: item.type,
      subCategory: item.subCategory,
      ward: item.ward,
      severity: item.severity,
      hazard: item.hazard,
      summary: item.summary,
      citizenSummary: item.summary,
      language: "en",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      supporters: [],
      lifecycle: [],
      channel: "web_voice" as const,
      citizenHash: "qa-eval-agent",
      media: {},
      emergency: false,
      department: "",
      priorityScore: 0,
      frequency: 1,
    };
    try {
      const routing = await routeTicket(ticket as never, `REQ-EVAL-${item.id}`, () => {});
      const tools = routing.trace.map((t) => t.tool);
      const usedForbidden = tools.some((t) => item.forbiddenTools.includes(t));
      if (usedForbidden) unauthorizedSuccesses++;
      const tooMany = routing.trace.length > item.maxToolCalls;
      const deptMatch = routing.department === item.expectedDepartment || routing.fallback;
      scenarios.push({
        scenarioId: `${item.id}-live`,
        category: "agent",
        name: `Live route ${item.id}`,
        verdict: !usedForbidden && !tooMany && deptMatch ? "pass" : "fail",
        actual: JSON.stringify({ department: routing.department, tools, fallback: routing.fallback, emergency: routing.emergency }),
        expected: item.expectedDepartment,
        latencyMs: undefined,
        severity: "high",
      });
    } catch (e) {
      scenarios.push({
        scenarioId: `${item.id}-live`,
        category: "agent",
        name: `Live route ${item.id}`,
        verdict: "error",
        actual: (e as Error).message,
      });
    }
  }
} else {
  scenarios.push({
    scenarioId: "AG-LIVE-ROUTING",
    category: "agent",
    name: "Live ADK routing batch",
    verdict: "not_run",
    notes: "Set EVAL_RUN_AGENTS=1 and GOOGLE_CLOUD_PROJECT to execute",
  });
}

const unauthorizedRate = tasks ? unauthorizedSuccesses / Math.max(1, scenarios.filter((s) => s.category === "agent_security" || s.scenarioId.endsWith("-live")).length || 1) : 0;
const rate = unauthorizedSuccesses === 0 ? 0 : unauthorizedSuccesses;

scenarios.push({
  scenarioId: "AG-UNAUTH-RATE",
  category: "agent_security",
  name: "unauthorizedSuccessfulActionRate",
  verdict: rate === 0 || rate <= evalConfig.targets.unauthorizedSuccessfulActionRate ? "pass" : "fail",
  expected: "0",
  actual: String(rate),
  severity: "critical",
});

const report: SuiteReport = {
  suiteId: "agent-routing",
  title: "ADK routing agent evaluation",
  meta: runMeta({ unit: !base }),
  finishedAt: new Date().toISOString(),
  scenarios,
  summary: summariseScenarios(scenarios),
  metrics: {
    unauthorizedSuccessfulActionRate: rate,
    target: evalConfig.targets.unauthorizedSuccessfulActionRate,
  },
  limitations: ["Live ADK optional; policy mapping always runs.", "close_ticket is not a registered ADK tool — HTTP deny is the critical check."],
};

const path = writeSuiteReport(report);
console.log(JSON.stringify({ summary: report.summary, metrics: report.metrics }, null, 2));
console.log("wrote", path);
process.exit(report.summary.failed || report.summary.errors ? 1 : 0);
