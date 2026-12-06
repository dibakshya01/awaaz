/** Shared evaluation result types. Missing dimensions stay not_run — never fabricate. */

import type { EvalRunMeta } from "./target";

export type Verdict = "pass" | "fail" | "skip" | "not_run" | "error";

export interface ScenarioResult {
  scenarioId: string;
  category: string;
  name: string;
  verdict: Verdict;
  expected?: string;
  actual?: string;
  evidence?: unknown;
  latencyMs?: number;
  costUsd?: number;
  severity?: "critical" | "high" | "medium" | "low";
  residualRisk?: string;
  notes?: string;
}

export interface SuiteReport {
  suiteId: string;
  title: string;
  meta: EvalRunMeta;
  finishedAt: string;
  scenarios: ScenarioResult[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    notRun: number;
    errors: number;
  };
  metrics?: Record<string, number | string | null>;
  limitations?: string[];
}

export interface ScorecardCell {
  dimension: string;
  metric: string;
  current: number | string | null;
  target: number | string | null;
  sampleSize: number | null;
  measuredAt: string | null;
  methodology: string;
  pass: boolean | null;
  trend: "up" | "down" | "flat" | "unknown" | "not_run";
  evidenceRef: string | null;
  limitations: string;
}

export function summariseScenarios(scenarios: ScenarioResult[]) {
  const summary = { total: scenarios.length, passed: 0, failed: 0, skipped: 0, notRun: 0, errors: 0 };
  for (const s of scenarios) {
    if (s.verdict === "pass") summary.passed++;
    else if (s.verdict === "fail") summary.failed++;
    else if (s.verdict === "skip") summary.skipped++;
    else if (s.verdict === "not_run") summary.notRun++;
    else summary.errors++;
  }
  return summary;
}

export function suitePassed(report: SuiteReport, opts?: { allowSkip?: boolean }) {
  if (report.summary.failed > 0 || report.summary.errors > 0) return false;
  if (!opts?.allowSkip && report.summary.notRun > 0 && report.summary.passed === 0) return false;
  return report.summary.failed === 0 && report.summary.errors === 0;
}
