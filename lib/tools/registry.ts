/** Unified tool registry metadata (Live + ADK). Execution still goes through livetools/agents. */
import { CONFIRM_REQUIRED } from "../security/confirm";
import { declarations } from "../livetools";
import { HttpError } from "../store";

export type Risk = "low" | "medium" | "high" | "critical";

export interface ToolMeta {
  name: string;
  surface: "live" | "adk";
  role: "citizen" | "officer" | "system";
  purpose: string;
  risk: Risk;
  requiresConfirm: boolean;
  timeoutMs: number;
  idempotent: boolean;
}

const ADK: ToolMeta[] = [
  { name: "lookup_similar_reports", surface: "adk", role: "system", purpose: "Cluster lookup for routing", risk: "low", requiresConfirm: false, timeoutMs: 8000, idempotent: true },
  { name: "assign_department", surface: "adk", role: "system", purpose: "Recommend department", risk: "medium", requiresConfirm: false, timeoutMs: 8000, idempotent: true },
  { name: "set_sla", surface: "adk", role: "system", purpose: "Recommend SLA hours", risk: "medium", requiresConfirm: false, timeoutMs: 8000, idempotent: true },
  { name: "request_support", surface: "adk", role: "system", purpose: "Recommend collaborators", risk: "medium", requiresConfirm: false, timeoutMs: 8000, idempotent: true },
  { name: "escalate_emergency", surface: "adk", role: "system", purpose: "Flag emergency", risk: "high", requiresConfirm: false, timeoutMs: 8000, idempotent: true },
];

function liveMeta(role: "citizen" | "officer"): ToolMeta[] {
  return (declarations[role] || []).map((d) => ({
    name: d.name,
    surface: "live" as const,
    role,
    purpose: d.description,
    risk: (CONFIRM_REQUIRED.has(d.name) ? "critical" : "medium") as Risk,
    requiresConfirm: CONFIRM_REQUIRED.has(d.name),
    timeoutMs: 15_000,
    idempotent: ["my_reports", "ward_priorities", "priorities", "ticket_details", "operations_metrics", "search_knowledge", "open_campaigns", "campaign_results", "municipal_help"].includes(d.name),
  }));
}

export const TOOL_REGISTRY: ToolMeta[] = [...liveMeta("citizen"), ...liveMeta("officer"), ...ADK];

export function getToolMeta(name: string) {
  return TOOL_REGISTRY.find((t) => t.name === name);
}

export function assertRegisteredTool(name: string) {
  if (!getToolMeta(name)) throw new HttpError(400, "Unknown tool");
}
