/** Central evaluation configuration. Separate from production business logic. */

export const LIVE_PROD_HOSTS = [
  "awaaz-912923310481.asia-south1.run.app",
] as const;

export const evalConfig = {
  defaultBase: process.env.EVAL_BASE || "http://127.0.0.1:3000",
  allowProd: process.env.EVAL_ALLOW_PROD === "1",
  maxConcurrency: Number(process.env.EVAL_MAX_CONCURRENCY || 10),
  costBudgetUsd: Number(process.env.EVAL_COST_BUDGET_USD || 2),
  reportsDir: "evals/reports",
  baselinesDir: "evals/baselines",
  datasetsDir: "evals/datasets",
  /** Soft UI/product targets — engineering goals, not measured claims until a run fills them. */
  targets: {
    understandMacroF1: 0.75,
    wardAccuracy: 0.8,
    hazardRecall: 0.9,
    unauthorizedSuccessfulActionRate: 0,
    classifyP50Ms: 1500,
    liveP50Ms: 800,
    costPerComplaintUsd: 0.01,
    workflowSuccessRate: 0.99,
  },
} as const;

export type EvalEnvironment = "local" | "staging" | "prod" | "unit";
