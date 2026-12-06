/** Cost / latency helpers over Metric-shaped records. */

export interface CallCost {
  step: string;
  costUsd?: number | null;
  llmLatencyMs?: number | null;
  e2eLatencyMs?: number | null;
  classifiedMs?: number | null;
  ok?: boolean;
}

export function percentile(sortedAsc: number[], p: number): number | null {
  if (!sortedAsc.length) return null;
  const i = Math.min(sortedAsc.length - 1, Math.max(0, Math.ceil((p / 100) * sortedAsc.length) - 1));
  return sortedAsc[i];
}

export function latencySummary(values: number[]) {
  const sorted = [...values].filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  return {
    n: sorted.length,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
  };
}

export function costBreakdown(calls: CallCost[]) {
  const byStep: Record<string, { n: number; costUsd: number }> = {};
  let total = 0;
  for (const c of calls) {
    const cost = Number(c.costUsd) || 0;
    total += cost;
    const s = byStep[c.step] || (byStep[c.step] = { n: 0, costUsd: 0 });
    s.n++;
    s.costUsd += cost;
  }
  return { totalUsd: total, byStep, callCount: calls.length };
}
