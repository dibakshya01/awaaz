import { HttpError } from "./store";

const AUDIO = /^audio\/(wav|x-wav|wave|mpeg|mp3|mp4|ogg|webm|aac|flac)/;
const IMAGE = /^image\/(jpeg|png|webp)/;

export async function readForm(req: Request, maxBytes = 14_000_000) {
  if (Number(req.headers.get("content-length") || 0) > maxBytes) throw new HttpError(413, "Upload too large");
  try { return await req.formData(); } catch { throw new HttpError(400, "Expected a form upload"); }
}
export async function file(form: FormData, key: string, kind: "audio" | "image") {
  const f = form.get(key);
  if (!f || typeof f === "string" || f.size === 0) return undefined;
  const mime = f.type.split(";")[0];
  if (!(kind === "audio" ? AUDIO : IMAGE).test(mime)) throw new HttpError(415, `Unsupported ${kind} format`);
  if (f.size > (kind === "audio" ? 5_000_000 : 6_000_000)) throw new HttpError(413, `${kind} too large`);
  return { data: Buffer.from(await f.arrayBuffer()), mime };
}
export const field = (form: FormData, key: string, max = 600) => String(form.get(key) ?? "").slice(0, max);
