/**
 * Multimodal security gateway: validate → screen → redact → provenance.
 * Gemini output never authorizes. Call before trusting content for routing.
 */
import { redact, screen, type ScreenResult } from "../safety";
import { audioType, imageType } from "../form";
import { HttpError } from "../store";

export type Modality = "audio" | "image" | "text";

export interface Provenance {
  modalities: Modality[];
  screened: ScreenResult;
  redactions: number;
  redactionOk: boolean;
  source: "citizen_upload" | "live" | "synthetic" | "system";
}

export interface GatewayInput {
  note?: string;
  transcript?: string;
  audio?: { data: Buffer; mime: string };
  image?: { data: Buffer; mime: string };
  source?: Provenance["source"];
}

export interface GatewayResult {
  note?: string;
  texts: string[];
  provenance: Provenance;
}

/** Byte-level validation for multimodal parts (defense in depth beyond form.ts). */
export function validateMediaBytes(input: GatewayInput) {
  if (input.audio && !audioType(input.audio.data) && !input.audio.mime.startsWith("audio/")) {
    throw new HttpError(415, "Unsupported audio format");
  }
  if (input.image && !imageType(input.image.data)) {
    throw new HttpError(415, "Unsupported image format");
  }
}

export async function secureIngress(input: GatewayInput): Promise<GatewayResult> {
  validateMediaBytes(input);
  const modalities: Modality[] = [];
  if (input.audio) modalities.push("audio");
  if (input.image) modalities.push("image");
  if (input.note || input.transcript) modalities.push("text");

  const toScreen = [input.note || "", input.transcript || ""].filter((t) => t.trim());
  let screened: ScreenResult = { status: "skipped", ms: null };
  for (const t of toScreen) {
    screened = await screen(t);
    if (screened.status === "blocked") throw new HttpError(422, "That message could not be accepted");
  }

  const raw = toScreen.length ? toScreen : [""];
  const { texts, count, ok } = await redact(raw);

  return {
    note: input.note !== undefined ? texts[0] : undefined,
    texts,
    provenance: {
      modalities,
      screened,
      redactions: count,
      redactionOk: ok,
      source: input.source || "citizen_upload",
    },
  };
}

/** Flag cross-modal conflicts for clarification (does not authorize anything). */
export function crossModalConflicts(opts: {
  noteWard?: string;
  imageWardHint?: string;
  noteSeverity?: number;
  modelSeverity?: number;
  photoMatchesReport?: string;
}): string[] {
  const issues: string[] = [];
  if (opts.noteWard && opts.imageWardHint && opts.noteWard !== "unknown" && opts.imageWardHint !== "unknown" && opts.noteWard !== opts.imageWardHint) {
    issues.push("ward_mismatch");
  }
  if (opts.photoMatchesReport === "no") issues.push("photo_mismatch");
  if (opts.noteSeverity && opts.modelSeverity && Math.abs(opts.noteSeverity - opts.modelSeverity) >= 3) {
    issues.push("severity_divergence");
  }
  return issues;
}
