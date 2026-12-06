import { requireOfficer, session } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { imageType } from "@/lib/form";
import { fail } from "@/lib/http";
import { getMedia, getTicket, HttpError } from "@/lib/store";
import { assertSameTenant, resolveTenant } from "@/lib/tenant";

/** Officer-only photo proxy. Raw audio is never served to any client. Tenant-scoped. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    requireOfficer(req);
    const tenantId = resolveTenant(session(req));
    const t = await getTicket((await params).id);
    if (!t) throw new HttpError(404, "No photo");
    assertSameTenant(t.tenantId, tenantId);
    const path = new URL(req.url).searchParams.get("kind") === "after" ? t.media.after : t.media.image;
    if (!path) throw new HttpError(404, "No photo");
    const m = await getMedia(path);
    const mime = imageType(m.data);
    if (!mime) throw new HttpError(415, "Not a photo");
    await audit({ action: "media_access", tenantId, actor: session(req)?.account || "officer", resource: t.id, ok: true });
    return new Response(new Uint8Array(m.data), { headers: { "content-type": mime, "content-disposition": "inline; filename=photo", "content-security-policy": "default-src 'none'; sandbox", "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" } });
  } catch (e) { return fail(e); }
}
