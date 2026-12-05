/** Public headline numbers for the landing page. Counts only. */
import { fail, json } from "@/lib/http";
import { percentile } from "@/lib/stats";
import { listMetrics, listTickets } from "@/lib/store";

export const dynamic = "force-dynamic";
let cache: { at: number; body: object } | undefined;
export async function GET() {
  try {
    if (!cache || Date.now() - cache.at > 60_000) {
      const [tickets, metrics] = await Promise.all([listTickets(), listMetrics()]);
      const live = metrics.filter((m) => m.ok && !m.synthetic);
      const reports = live.filter((m) => m.step === "understand");
      cache = { at: Date.now(), body: {
        voices: tickets.length, sample: tickets.filter((t) => t.synthetic || t.seed).length,
        liveReplyMs: percentile(live.filter((m) => m.step === "live_turn").map((m) => m.llmLatencyMs), 50),
        understandMs: percentile(live.filter((m) => m.step === "understand").map((m) => m.classifiedMs || m.llmLatencyMs), 50),
        costPerReportUsd: reports.length ? reports.reduce((a, m) => a + m.costUsd, 0) / reports.length : null,
      } };
    }
    return json(cache.body);
  } catch (e) { return fail(e); }
}
