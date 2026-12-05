import { checkPasscode, COOKIE, isOfficer, issueSession } from "@/lib/auth";
import { config } from "@/lib/config";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { HttpError } from "@/lib/store";

export const dynamic = "force-dynamic";
const cookie = (value: string, age: number) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

export const GET = (req: Request) => json({ officer: isOfficer(req), demoPasscode: config.showDemoPasscode ? config.officerPasscode : null });

export async function POST(req: Request) {
  try {
    sameOrigin(req); rateLimit(req, "login", 10);
    const { passcode } = (await req.json().catch(() => ({}))) as { passcode?: string };
    if (!config.sessionSecret || !checkPasscode(String(passcode ?? ""))) throw new HttpError(401, "Wrong passcode");
    return json({ officer: true }, 200, { "set-cookie": cookie(issueSession(), 8 * 3600) });
  } catch (e) { return fail(e); }
}
export const DELETE = () => json({ officer: false }, 200, { "set-cookie": cookie("", 0) });
