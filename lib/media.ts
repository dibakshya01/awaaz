"use client";
/** Helpers for what a phone hands us: GPS inside a photo, and a still from a short video. */

/** Reads GPS from a JPEG's EXIF before we re-encode it (which drops all metadata). */
export async function photoGps(file: File): Promise<{ lat: number; lng: number } | null> {
  try {
    const v = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (v.getUint16(0) !== 0xffd8) return null;
    for (let o = 2; o + 4 < v.byteLength; o += 2 + v.getUint16(o + 2)) {
      if (v.getUint16(o) !== 0xffe1 || v.getUint32(o + 4) !== 0x45786966) continue;
      const base = o + 10, le = v.getUint16(base) === 0x4949;
      const u16 = (p: number) => v.getUint16(base + p, le), u32 = (p: number) => v.getUint32(base + p, le);
      const entries = (ifd: number) => Array.from({ length: u16(ifd) }, (_, i) => ifd + 2 + i * 12);
      const gpsPtr = entries(u32(4)).find((e) => u16(e) === 0x8825);
      if (gpsPtr === undefined) return null;
      const tags = new Map(entries(u32(gpsPtr + 8)).map((e) => [u16(e), e]));
      const deg = (tag: number) => { const p = u32(tags.get(tag)! + 8); return [0, 1, 2].reduce((a, i) => a + u32(p + i * 8) / u32(p + i * 8 + 4) / 60 ** i, 0); };
      const ref = (tag: number) => String.fromCharCode(v.getUint8(base + tags.get(tag)! + 8));
      const lat = deg(2) * (ref(1) === "S" ? -1 : 1), lng = deg(4) * (ref(3) === "W" ? -1 : 1);
      return Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) ? { lat, lng } : null;
    }
  } catch {}
  return null;
}

/** One frame from the middle of a short video, so it can travel as a photo. */
export function videoFrame(file: File, max = 1280): Promise<Blob> {
  return new Promise((res, rej) => {
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    const fail = () => { URL.revokeObjectURL(url); rej(new Error("Could not read that video. A photo works too.")); };
    const timer = setTimeout(fail, 10_000);
    v.muted = true; v.playsInline = true; v.preload = "auto";
    v.onloadedmetadata = () => { v.currentTime = Math.min(2, (v.duration || 2) / 2); };
    v.onseeked = () => {
      const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
      const c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      clearTimeout(timer); URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? res(b) : fail()), "image/jpeg", 0.82);
    };
    v.onerror = fail; v.src = url; v.load();
  });
}
