import { requireOfficer } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { summarise } from "@/lib/stats";
import { listMetrics } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    requireOfficer(req);
    const hours = Number(new URL(req.url).searchParams.get("window")) || 0;
    const all = await listMetrics(2000);
    const rows = hours ? all.filter((m) => Date.parse(m.createdAt) > Date.now() - hours * 3600_000) : all;
    return json({ summary: summarise(rows), series: rows.slice(0, 200) });
  } catch (e) { return fail(e); }
}
