/** Server-side Confirm capability tokens for mutating Live tools. UI Confirm alone is insufficient. */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { config } from "../config";
import { HttpError } from "../store";

const TTL_MS = 120_000;

export type ConfirmPayload = {
  tool: string;
  argsHash: string;
  actor: string;
  tenantId: string;
  exp: number;
  nonce: string;
};

function secret() {
  const s = config.sessionSecret || config.internalSecret;
  if (!s) throw new HttpError(500, "Confirm tokens unavailable");
  return s;
}

export function hashArgs(args: Record<string, unknown>) {
  return createHmac("sha256", "awaaz-confirm-args").update(JSON.stringify(args || {})).digest("base64url");
}

export function issueConfirmToken(input: { tool: string; args: Record<string, unknown>; actor: string; tenantId: string }, now = Date.now()) {
  const payload: ConfirmPayload = {
    tool: input.tool,
    argsHash: hashArgs(input.args),
    actor: input.actor,
    tenantId: input.tenantId,
    exp: now + TTL_MS,
    nonce: randomBytes(8).toString("base64url"),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret()).update(`confirm:${body}`).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyConfirmToken(
  token: string | undefined,
  expected: { tool: string; args: Record<string, unknown>; actor: string; tenantId: string },
  now = Date.now(),
) {
  if (!token) throw new HttpError(403, "Human confirmation required");
  const [body, sig, extra] = token.split(".");
  if (!sig || extra !== undefined) throw new HttpError(403, "Invalid confirmation");
  const want = createHmac("sha256", secret()).update(`confirm:${body}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(403, "Invalid confirmation");
  let payload: ConfirmPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString()) as ConfirmPayload;
  } catch {
    throw new HttpError(403, "Invalid confirmation");
  }
  if (payload.exp < now) throw new HttpError(403, "Confirmation expired");
  if (payload.tool !== expected.tool) throw new HttpError(403, "Confirmation tool mismatch");
  if (payload.actor !== expected.actor) throw new HttpError(403, "Confirmation actor mismatch");
  if (payload.tenantId !== expected.tenantId) throw new HttpError(403, "Confirmation tenant mismatch");
  if (payload.argsHash !== hashArgs(expected.args)) throw new HttpError(403, "Confirmation arguments changed");
  return payload;
}

/** Tools that must present a Confirm token on HTTP/WS execution. */
export const CONFIRM_REQUIRED = new Set([
  "move_ticket",
  "start_campaign",
  "object_to_closure",
  "add_document",
  "update_document",
]);
