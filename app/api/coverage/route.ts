import { coords, isOnboarded } from "@/lib/areas";
import { fail, json, rateLimit } from "@/lib/http";
import { findPetition, requireArea } from "@/lib/petitions";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    rateLimit(req, "coverage", 30);
    const a = requireArea(new URL(req.url).searchParams.get("area") || "");
    const onboarded = isOnboarded(a);
    const petition = onboarded ? undefined : await findPetition(a.slug);
    return json({ ...a, onboarded, coords: coords(a), petition: petition ? { signatures: petition.signatures } : null });
  } catch (e) { return fail(e); }
}
