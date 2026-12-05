import { config } from "@/lib/config";
export const dynamic = "force-dynamic";
export const GET = () => Response.json({ ok: true, model: config.model, region: config.modelLocation, live: config.liveModel });
