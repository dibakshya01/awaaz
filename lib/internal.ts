import { createHash, timingSafeEqual } from "node:crypto";
import { HttpError } from "./store";

/** Calls from the voice WebSocket bridge in this same process. */
export function requireInternal(req: Request) {
  const given = createHash("sha256").update(req.headers.get("x-internal") || "").digest();
  const want = process.env.INTERNAL_SECRET;
  if (!want || !timingSafeEqual(given, createHash("sha256").update(want).digest())) throw new HttpError(404, "Not found");
}
