import { config } from "./config";
import { gcpPost } from "./gcp";

const INFO_TYPES = ["PHONE_NUMBER", "EMAIL_ADDRESS", "PERSON_NAME", "INDIA_AADHAAR_INDIVIDUAL", "INDIA_PAN_INDIVIDUAL", "CREDIT_CARD_NUMBER", "PASSPORT"];
export const REDACTION_UNAVAILABLE = "[withheld: redaction unavailable]";

/** Local backstop for Indian phone numbers, Aadhaar-like digit runs and emails. */
export function localRedact(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL_ADDRESS]")
    .replace(/(?<![\p{N}])\p{Nd}{4}[ -]?\p{Nd}{4}[ -]?\p{Nd}{4}(?![\p{N}])/gu, "[ID_NUMBER]")
    .replace(/(?<![\p{N}])(?:\+?91[ -]?)?\p{Nd}{5}[ -]?\p{Nd}{5}(?![\p{N}])/gu, "[PHONE_NUMBER]");
}

/** Redacts several strings in one DLP call. Fails closed: never returns unredacted text on error. */
export async function redact(texts: string[]): Promise<{ texts: string[]; count: number; ms: number; ok: boolean }> {
  const started = Date.now();
  if (!texts.some((t) => t.trim())) return { texts, count: 0, ms: 0, ok: true };
  try {
    const res = await gcpPost<{ item: { table: { rows: { values: { stringValue?: string }[] }[] } }; overview?: { transformationSummaries?: { results?: { count?: string }[] }[] } }>(
      `https://dlp.googleapis.com/v2/projects/${config.project}/locations/${config.dlpLocation}/content:deidentify`,
      {
        item: { table: { headers: [{ name: "text" }], rows: texts.map((t) => ({ values: [{ stringValue: localRedact(t) }] })) } },
        inspectConfig: { infoTypes: INFO_TYPES.map((name) => ({ name })), minLikelihood: "POSSIBLE" },
        deidentifyConfig: { infoTypeTransformations: { transformations: [{ primitiveTransformation: { replaceWithInfoTypeConfig: {} } }] } },
      },
      config.project,
    );
    const out = res.item.table.rows.map((r) => r.values[0]?.stringValue ?? "");
    const count = out.join(" ").match(/\[[A-Z_]{4,}\]/g)?.length ?? 0;
    return { texts: out, count, ms: Date.now() - started, ok: true };
  } catch (e) {
    console.error("dlp_failed", (e as Error).message);
    return { texts: texts.map((t) => (t.trim() ? REDACTION_UNAVAILABLE : t)), count: 0, ms: Date.now() - started, ok: false };
  }
}

// Campaign wording is public, so it also has to pass the content filters.
export type ScreenResult = { status: "clean" | "blocked" | "unavailable" | "skipped"; ms: number | null };

/** Model Armor screen for prompt injection and jailbreak attempts on inbound text. */
export async function screen(text: string, publicContent = false): Promise<ScreenResult> {
  if (!text.trim()) return { status: "skipped", ms: null };
  if (!config.armorTemplate) return { status: "unavailable", ms: null };
  const started = Date.now();
  for (let attempt = 1; ; attempt++) try {
    const res = await gcpPost<{ sanitizationResult?: { filterMatchState?: string; filterResults?: Record<string, { piAndJailbreakFilterResult?: { matchState?: string } }> } }>(
      `https://modelarmor.${config.armorLocation}.rep.googleapis.com/v1/projects/${config.project}/locations/${config.armorLocation}/templates/${config.armorTemplate}:sanitizeUserPrompt`,
      { userPromptData: { text } },
      config.project,
    );
    const pi = res.sanitizationResult?.filterResults?.pi_and_jailbreak?.piAndJailbreakFilterResult?.matchState;
    const any = publicContent && res.sanitizationResult?.filterMatchState === "MATCH_FOUND";
    return { status: pi === "MATCH_FOUND" || any ? "blocked" : "clean", ms: Date.now() - started };
  } catch (e) {
    console.error("model_armor_failed", attempt, (e as Error).message);
    if (attempt >= 2) return { status: "unavailable", ms: Date.now() - started };
    await new Promise((r) => setTimeout(r, 250)); // one more try before giving up
  }
}

/** Screening is switched on but could not answer. Inbound reports are held then, unless MODEL_ARMOR_FAIL_OPEN=true. */
export const screeningDown = (r: ScreenResult) => r.status === "unavailable" && !!config.armorTemplate && !config.armorFailOpen;
export const SCREENING_DOWN_MESSAGE = "Reports are paused for a moment while a safety check recovers. Nothing was filed. Please try again.";
