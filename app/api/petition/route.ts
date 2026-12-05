import { readJson } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { openPetition } from "@/lib/petitions";

export async function POST(req: Request) {
  try {
    sameOrigin(req); rateLimit(req, "petition-new", 5);
    const b = await readJson<{ area?: string }>(req);
    const r = await openPetition(String(b.area || ""));
    return json({ slug: r.petition.slug, created: r.created });
  } catch (e) { return fail(e); }
}
