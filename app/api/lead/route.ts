import { readJson } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { saveLead } from "@/lib/leads";

export async function POST(req: Request) {
  try {
    sameOrigin(req); rateLimit(req, "lead", 4, 10 * 60_000);
    return json(await saveLead(await readJson<Record<string, unknown>>(req)));
  } catch (e) { return fail(e); }
}
