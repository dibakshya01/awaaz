import { readJson } from "@/lib/form";
import { fail, json, rateLimit, sameOrigin } from "@/lib/http";
import { checkCode, passCookie } from "@/lib/pass";
import { HttpError } from "@/lib/store";

export async function POST(req: Request) {
  try {
    sameOrigin(req); rateLimit(req, "pass", 10);
    const { code } = await readJson<{ code?: string }>(req);
    if (!checkCode(String(code || ""))) throw new HttpError(401, "That access code is not valid");
    return json({ pass: true }, 200, { "set-cookie": passCookie() });
  } catch (e) { return fail(e); }
}
