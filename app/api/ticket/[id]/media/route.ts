import { requireOfficer } from "@/lib/auth";
import { imageType } from "@/lib/form";
import { fail } from "@/lib/http";
import { getMedia, getTicket, HttpError } from "@/lib/store";

/** Officer-only photo proxy. Raw audio is never served to any client. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    requireOfficer(req);
    const t = await getTicket((await params).id);
    const path = new URL(req.url).searchParams.get("kind") === "after" ? t?.media.after : t?.media.image;
    if (!path) throw new HttpError(404, "No photo");
    const m = await getMedia(path);
    const mime = imageType(m.data);
    if (!mime) throw new HttpError(415, "Not a photo");
    return new Response(new Uint8Array(m.data), { headers: { "content-type": mime, "content-disposition": "inline; filename=photo", "content-security-policy": "default-src 'none'; sandbox", "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" } });
  } catch (e) { return fail(e); }
}
