/** Resolve and guard evaluation targets. Never hit production without EVAL_ALLOW_PROD=1. */
import { execFileSync } from "node:child_process";
import { LIVE_PROD_HOSTS, evalConfig, type EvalEnvironment } from "../config/eval.config";

export interface EvalRunMeta {
  environment: EvalEnvironment;
  baseUrl: string | null;
  gitSha: string;
  startedAt: string;
  synthetic: true;
  allowProd: boolean;
}

export function gitSha(): string {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

export function classifyHost(base: string): EvalEnvironment {
  try {
    const host = new URL(base).hostname;
    if (host === "127.0.0.1" || host === "localhost") return "local";
    if ((LIVE_PROD_HOSTS as readonly string[]).includes(host)) return "prod";
    return "staging";
  } catch {
    return "local";
  }
}

/** Throws if EVAL_BASE points at the live demo without explicit authorization. */
export function assertSafeTarget(base = evalConfig.defaultBase): EvalEnvironment {
  const env = classifyHost(base);
  if (env === "prod" && !evalConfig.allowProd) {
    throw new Error(
      `Refusing to run evaluation against production host (${base}). ` +
        `Set EVAL_ALLOW_PROD=1 only with explicit authorization. Prefer local or staging.`,
    );
  }
  return env;
}

export function runMeta(opts?: { baseUrl?: string | null; unit?: boolean }): EvalRunMeta {
  const baseUrl = opts?.unit ? null : opts?.baseUrl ?? evalConfig.defaultBase;
  const environment = opts?.unit ? "unit" : assertSafeTarget(baseUrl!);
  return {
    environment,
    baseUrl,
    gitSha: gitSha(),
    startedAt: new Date().toISOString(),
    synthetic: true,
    allowProd: evalConfig.allowProd,
  };
}
