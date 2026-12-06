import { imageType } from "@/lib/form";
import { fail, rateLimit } from "@/lib/http";
import { getMedia, getTicket, HttpError } from "@/lib/store";

/** The reporter's own photo, only when they chose to show it on the public feed. Every other photo stays officer-only. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    rateLimit(req, "photo", 120);
    const t = await getTicket((await params).id);
    if (!t?.publicPhoto || !t.media.image) throw new HttpError(404, "No photo");
    const m = await getMedia(t.media.image);
    const mime = imageType(m.data);
    if (!mime) throw new HttpError(415, "Not a photo");
    return new Response(new Uint8Array(m.data), { headers: { "content-type": mime, "content-disposition": "inline; filename=photo", "content-security-policy": "default-src 'none'; sandbox", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } });
  } catch (e) { return fail(e); }
}
