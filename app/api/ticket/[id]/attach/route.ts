import { citizenAttach } from "@/lib/actions";
import { citizenHash } from "@/lib/auth";
import { file, readForm } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { HttpError } from "@/lib/store";

/** The reporter adds a photo or the exact place to a report they already sent. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(req); rateLimit(req, "attach", 12);
    const form = await readForm(req);
    const lat = Number(form.get("lat")), lng = Number(form.get("lng"));
    const geo = lat && lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : undefined;
    const image = await file(form, "image", "image");
    if (!geo && !image) throw new HttpError(400, "Send a photo or a location");
    const t = await citizenAttach((await params).id, citizenHash(req), { image, geo });
    return json({ hasPhoto: !!t.media.image, hasLocation: !!t.geo });
  } catch (e) { return fail(e); }
}
