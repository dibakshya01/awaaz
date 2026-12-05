import type { Metric, MetricStep } from "./types";

/** Nearest-rank percentile. */
export function percentile(values: number[], p: number): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))];
}

export const STEPS: MetricStep[] = ["understand", "route_agent", "reply_agent", "live_turn", "tts", "verify_fix", "campaign_reply", "campaign_synthesis"];

export function summarise(metrics: Metric[]) {
  const steps = STEPS.map((step) => {
    // The understanding headline is about voice: typed reports are counted in totals but not in this row.
    const m = metrics.filter((x) => x.step === step && x.ok && (step !== "understand" || x.audioTokens > 0));
    const nums = (f: (x: Metric) => number | null | undefined) => m.map(f).filter((v): v is number => typeof v === "number");
    return {
      step, calls: m.length,
      classifiedP50: percentile(nums((x) => x.classifiedMs), 50),
      ttftP50: percentile(nums((x) => x.ttftMs), 50),
      llmP50: percentile(nums((x) => x.llmLatencyMs), 50),
      llmP95: percentile(nums((x) => x.llmLatencyMs), 95),
      e2eP50: percentile(nums((x) => x.e2eLatencyMs), 50),
      e2eP95: percentile(nums((x) => x.e2eLatencyMs), 95),
      avgCostUsd: m.length ? m.reduce((a, x) => a + x.costUsd, 0) / m.length : 0,
      totalCostUsd: m.reduce((a, x) => a + x.costUsd, 0),
    };
  }).filter((s) => s.calls);
  return {
    totalCalls: metrics.length,
    failedCalls: metrics.filter((m) => !m.ok).length,
    totalCostUsd: metrics.reduce((a, m) => a + m.costUsd, 0),
    totalTokens: metrics.reduce((a, m) => a + m.inputTokens + m.outputTokens + m.thoughtTokens, 0),
    steps,
  };
}
