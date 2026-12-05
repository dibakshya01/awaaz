/**
 * USD per 1M tokens, Standard tier, from the published Vertex AI / Agent Platform price list
 * (read 2026-12-05). Regional (non-global) endpoints are about 10% above global.
 * Estimates ignore promotional credits.
 */
export interface Price { textInput: number; audioInput: number; imageInput: number; textOutput: number; audioOutput: number }

const flashLite = { textInput: 0.33, audioInput: 0.33, imageInput: 0.33, textOutput: 2.75, audioOutput: 2.75 };
export const PRICES: Record<string, Price> = {
  "gemini-3.5-flash-lite@regional": flashLite,
  "gemini-3.5-flash-lite@global": { textInput: 0.3, audioInput: 0.3, imageInput: 0.3, textOutput: 2.5, audioOutput: 2.5 },
  "gemini-3.5-flash@regional": { textInput: 1.65, audioInput: 1.65, imageInput: 1.65, textOutput: 9.9, audioOutput: 9.9 },
  "gemini-3.8-live@regional": { textInput: 0.75, audioInput: 3.0, imageInput: 1.0, textOutput: 4.5, audioOutput: 12.0 },
  "gemini-3.8-flash-lite-tts@global": { textInput: 0.5, audioInput: 0.5, imageInput: 0.5, textOutput: 6.0, audioOutput: 6.0 },
};

export const priceFor = (model: string, location: string): Price => PRICES[`${model}@${location === "global" ? "global" : "regional"}`] ?? flashLite;

export interface Usage { inputTokens: number; audioTokens: number; imageTokens: number; outputTokens: number; audioOutputTokens?: number; thoughtTokens: number }

export function costUsd(u: Usage, model: string, location: string) {
  const p = priceFor(model, location);
  const textIn = Math.max(0, u.inputTokens - u.audioTokens - u.imageTokens);
  const audioOut = u.audioOutputTokens || 0;
  return (textIn * p.textInput + u.audioTokens * p.audioInput + u.imageTokens * p.imageInput +
    (Math.max(0, u.outputTokens - audioOut) + u.thoughtTokens) * p.textOutput + audioOut * p.audioOutput) / 1_000_000;
}
