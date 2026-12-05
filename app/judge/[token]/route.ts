import { rateLimit } from "@/lib/http";
import { checkCode, passCookie } from "@/lib/pass";

export const dynamic = "force-dynamic";
const go = (location: string, cookie?: string) => new Response(null, { status: 303, headers: { location, "cache-control": "no-store", "referrer-policy": "no-referrer", ...(cookie ? { "set-cookie": cookie } : {}) } });

/** The one-click link given to reviewers. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try { rateLimit(req, "pass", 20); } catch { return go("/login"); }
  return checkCode((await params).token) ? go("/?judge=1", passCookie()) : go("/login?as=officer&code=invalid");
}
