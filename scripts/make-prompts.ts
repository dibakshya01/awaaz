/** Renders the voice guide lines once with Gemini speech (then compressed to mp3 with ffmpeg). Run: npx vite-node --config vitest.config.ts scripts/make-prompts.ts */
import { existsSync, writeFileSync } from "node:fs";
import { LANG_INDEX, PROMPTS, type PromptKey } from "@/lib/prompts";
import { speak } from "@/lib/tts";

for (const key of Object.keys(PROMPTS) as PromptKey[]) for (const [lang, i] of Object.entries(LANG_INDEX)) {
  const file = `public/prompts/${key}-${lang}.wav`;
  if (existsSync(file) && !process.env.FORCE) continue;
  writeFileSync(file, await speak(PROMPTS[key][i], `REQ-PROMPT-${key}-${lang}`));
  console.log(file);
}
process.exit(0);
