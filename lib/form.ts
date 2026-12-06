import { HttpError } from "./store";

const AUDIO = new Set(["audio/wav", "audio/x-wav", "audio/wave", "audio/mpeg", "audio/mp3", "audio/mp4", "audio/ogg", "audio/webm", "audio/aac", "audio/flac"]);

/** The type is decided by the bytes, never by what the sender claims. */
export function imageType(b: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Sniffs the common audio containers. A claimed type alone is never enough. */
export function audioType(b: Buffer): boolean {
  if (b.length < 12) return false;
  const a = (from: number, to: number) => b.toString("ascii", from, to);
  return (a(0, 4) === "RIFF" && a(8, 12) === "WAVE") || a(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || a(0, 4) === "OggS" || a(0, 4) === "fLaC" || a(4, 8) === "ftyp" || (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3);
}

/** Reads at most maxBytes, whatever Content-Length says (or omits). */
export async function readBytes(req: Request, maxBytes: number): Promise<Buffer> {
  if (Number(req.headers.get("content-length") || 0) > maxBytes) throw new HttpError(413, "Upload too large");
  const reader = req.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return Buffer.concat(parts);
    size += value.length;
    if (size > maxBytes) { reader.cancel().catch(() => {}); throw new HttpError(413, "Upload too large"); }
    parts.push(value);
  }
}
export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 16_000): Promise<T> {
  const raw = await readBytes(req, maxBytes);
  try { const v = JSON.parse(raw.toString() || "{}"); return (v && typeof v === "object" ? v : {}) as T; } catch { return {} as T; }
}
export async function readForm(req: Request, maxBytes = 14_000_000) {
  const raw = await readBytes(req, maxBytes);
  try { return await new Response(new Uint8Array(raw), { headers: { "content-type": req.headers.get("content-type") || "" } }).formData(); }
  catch { throw new HttpError(400, "Expected a form upload"); }
}
export async function file(form: FormData, key: string, kind: "audio" | "image") {
  const f = form.get(key);
  if (!f || typeof f === "string" || f.size === 0) return undefined;
  if (f.size > (kind === "audio" ? 5_000_000 : 6_000_000)) throw new HttpError(413, `${kind} too large`);
  const data = Buffer.from(await f.arrayBuffer());
  const claimed = f.type.split(";")[0].trim().toLowerCase();
  const mime = kind === "image" ? imageType(data) : AUDIO.has(claimed) && audioType(data) ? claimed : null;
  if (!mime) throw new HttpError(415, `Unsupported ${kind} format`);
  return { data, mime };
}
export const field = (form: FormData, key: string, max = 600) => String(form.get(key) ?? "").slice(0, max);
