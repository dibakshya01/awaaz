import { HttpError } from "./store";

const AUDIO = new Set(["audio/wav", "audio/x-wav", "audio/wave", "audio/mpeg", "audio/mp3", "audio/mp4", "audio/ogg", "audio/webm", "audio/aac", "audio/flac"]);

/** The type is decided by the bytes, never by what the sender claims. */
export function imageType(b: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Sniff common audio containers. Claimed MIME alone is never trusted. */
export function audioType(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WAVE") return "audio/wav";
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return "audio/mpeg";
  if (b.toString("ascii", 0, 3) === "ID3") return "audio/mpeg";
  if (b.toString("ascii", 0, 4) === "OggS") return "audio/ogg";
  if (b.toString("ascii", 0, 4) === "fLaC") return "audio/flac";
  // WebM / EBML
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "audio/webm";
  // MP4 / M4A — ftyp box
  if (b.toString("ascii", 4, 8) === "ftyp") return "audio/mp4";
  return null;
}

/** Strip JPEG APP1 (EXIF) / APP0 segments when present — reduces GPS/leakage before model or storage. PNG/WebP returned unchanged. */
export function stripImageMetadata(b: Buffer): Buffer {
  if (imageType(b) !== "image/jpeg" || b.length < 4) return b;
  const out: number[] = [0xff, 0xd8];
  let i = 2;
  while (i < b.length - 1) {
    if (b[i] !== 0xff) { out.push(...b.subarray(i)); break; }
    const marker = b[i + 1];
    if (marker === 0xda) { out.push(...b.subarray(i)); break; } // SOS — rest is image data
    if (marker === 0xd9) { out.push(0xff, 0xd9); break; }
    if (marker === 0xd8) { i += 2; continue; }
    const len = b.readUInt16BE(i + 2);
    // Drop APP0/APP1 (JFIF/EXIF) and APP13; keep other markers
    if (marker === 0xe0 || marker === 0xe1 || marker === 0xed) {
      i += 2 + len;
      continue;
    }
    out.push(...b.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return Buffer.from(out);
}

/** Rough pixel bound for JPEG/PNG/WebP (width*height). Returns null if unknown. */
export function imagePixelEstimate(b: Buffer): number | null {
  const mime = imageType(b);
  if (mime === "image/png" && b.length > 24) return b.readUInt32BE(16) * b.readUInt32BE(20);
  if (mime === "image/jpeg") {
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) break;
      const marker = b[i + 1];
      if (marker === 0xd8 || marker === 0xd9) { i += 2; continue; }
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return b.readUInt16BE(i + 5) * b.readUInt16BE(i + 7);
      i += 2 + len;
    }
  }
  return null;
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
  const raw = Buffer.from(await f.arrayBuffer());
  const claimed = f.type.split(";")[0].trim().toLowerCase();
  let mime: string | null = null;
  let data: Buffer = raw;
  if (kind === "image") {
    mime = imageType(raw);
    const pixels = imagePixelEstimate(raw);
    if (pixels != null && pixels > 40_000_000) throw new HttpError(413, "Image dimensions too large");
    if (mime) data = Buffer.from(stripImageMetadata(raw));
  } else {
    mime = audioType(raw);
    // Allow claimed type only when bytes sniff failed on rare codecs AND claim is in allowlist (still reject HTML/svg).
    if (!mime && AUDIO.has(claimed) && !raw.toString("utf8", 0, Math.min(64, raw.length)).includes("<")) mime = claimed;
  }
  if (!mime) throw new HttpError(415, `Unsupported ${kind} format`);
  return { data, mime };
}
export const field = (form: FormData, key: string, max = 600) => String(form.get(key) ?? "").slice(0, max);
