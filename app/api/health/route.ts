import { config } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Liveness + dependency hints. Does not require auth. Never exposes secrets. */
export async function GET() {
  const deps: Record<string, "ok" | "unconfigured" | "unknown"> = {
    firestore: config.project ? "unknown" : "unconfigured",
    gcs: config.mediaBucket ? "unknown" : "unconfigured",
    modelArmor: config.armorTemplate ? "unknown" : "unconfigured",
    dlp: config.project ? "unknown" : "unconfigured",
    session: config.sessionSecret ? "ok" : "unconfigured",
  };
  // Soft probe: we do not call GCP on every health check (cost/latency). Presence of config = configured.
  if (config.project) deps.firestore = "ok";
  if (config.mediaBucket) deps.gcs = "ok";
  if (config.armorTemplate) deps.modelArmor = "ok";
  if (config.project) deps.dlp = "ok";

  const degraded = Object.values(deps).some((v) => v === "unconfigured");
  return Response.json({
    ok: true,
    degraded,
    model: config.model,
    region: config.modelLocation,
    live: config.liveModel,
    hedgeNote: "TTS/global hedge is an accepted privacy risk unless GEMINI_TTS_LOCATION is set to a regional endpoint",
    deps,
  });
}
