import { GoogleGenAI } from "@google/genai";
import { config } from "./config";
import { costUsd, type Usage } from "./pricing";
import { saveMetric } from "./store";
import type { Metric, MetricStep } from "./types";

const clients = new Map<string, GoogleGenAI>();
export function ai(location = config.modelLocation) {
  let c = clients.get(location);
  if (!c) clients.set(location, (c = new GoogleGenAI({ vertexai: true, project: config.project, location })));
  return c;
}

export const emptyUsage = (): Usage => ({ inputTokens: 0, audioTokens: 0, imageTokens: 0, outputTokens: 0, audioOutputTokens: 0, thoughtTokens: 0 });

type Detail = { modality?: string; tokenCount?: number };
export function addUsage(into: Usage, m: unknown): Usage {
  const u = (m || {}) as { promptTokenCount?: number; candidatesTokenCount?: number; responseTokenCount?: number; thoughtsTokenCount?: number; promptTokensDetails?: Detail[]; candidatesTokensDetails?: Detail[]; responseTokensDetails?: Detail[] };
  const pick = (d: Detail[] | undefined, mod: string) => d?.filter((x) => x.modality === mod).reduce((a, x) => a + (x.tokenCount || 0), 0) || 0;
  into.inputTokens += u.promptTokenCount || 0;
  into.outputTokens += u.candidatesTokenCount ?? u.responseTokenCount ?? 0;
  into.thoughtTokens += u.thoughtsTokenCount || 0;
  into.audioTokens += pick(u.promptTokensDetails, "AUDIO");
  into.imageTokens += pick(u.promptTokensDetails, "IMAGE");
  into.audioOutputTokens = (into.audioOutputTokens || 0) + pick(u.candidatesTokensDetails ?? u.responseTokensDetails, "AUDIO");
  return into;
}

export async function recordCall(a: {
  requestId: string; ticketId?: string; tenantId?: string; modality?: Metric["modality"]; language?: string; retryCount?: number;
  step: MetricStep; model?: string; location?: string; usage: Usage;
  llmMs: number; e2eMs?: number; ttftMs?: number | null; classifiedMs?: number | null; armorMs?: number | null; dlpMs?: number | null; ok?: boolean; synthetic?: boolean;
}): Promise<Metric> {
  const model = a.model || config.model, location = a.location || config.modelLocation;
  const m: Metric = {
    requestId: a.requestId, ticketId: a.ticketId, tenantId: a.tenantId, modality: a.modality, language: a.language, retryCount: a.retryCount,
    step: a.step, model, region: location,
    ttftMs: a.ttftMs ?? null, classifiedMs: a.classifiedMs ?? null, llmLatencyMs: Math.round(a.llmMs), e2eLatencyMs: Math.round(a.e2eMs ?? a.llmMs),
    armorMs: a.armorMs ?? null, dlpMs: a.dlpMs ?? null,
    inputTokens: a.usage.inputTokens, audioTokens: a.usage.audioTokens, imageTokens: a.usage.imageTokens,
    outputTokens: a.usage.outputTokens, thoughtTokens: a.usage.thoughtTokens,
    costUsd: costUsd(a.usage, model, location), ok: a.ok ?? true, synthetic: a.synthetic, createdAt: new Date().toISOString(),
  };
  await saveMetric(m);
  return m;
}
