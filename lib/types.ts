export type TicketState = "New" | "Routed" | "InProgress" | "Resolved" | "Closed";
export type Lang = "en" | "hi" | "bn" | "ta" | "mr" | "other";

export interface Classification {
  isCivicIssue: boolean;
  /** "question" when the person only wants information and reports nothing broken. */
  intent?: "report" | "question" | "other";
  transcript: string;
  language: Lang;
  type: string;
  subCategory: string;
  wardMentioned: string;
  summary: string;
  citizenSummary: string;
  modelSeverity: number;
  sentiment: "calm" | "concerned" | "frustrated" | "angry" | "distressed";
  hazard: boolean;
  photoObservation: string;
  photoMatchesReport: "yes" | "no" | "no_photo";
  confidence: number;
}

export interface LifecycleEvent { state: TicketState; at: string; by: string; note?: string }
export interface AgentStep { tool: string; args: Record<string, unknown>; result: string; at: string }
export interface Verification { verdict: "fixed" | "not_fixed" | "unclear"; reason: string; confidence: number; officerOverride?: boolean }
export interface CitizenUpdate { at: string; message: string; channel: "email" | "onscreen"; delivery: "sent" | "failed" | "shown"; state: TicketState }

export interface Ticket {
  id: string;
  /** Municipality scope. Missing on legacy rows → treated as default pilot tenant. */
  tenantId?: string;
  /** Optimistic concurrency / etag for officer updates. */
  version?: number;
  grievanceId: string;
  citizenHash: string;
  /** Where the reporter stood, if they chose to share it. Officers only. */
  geo?: { lat: number; lng: number };
  type: string;
  subCategory: string;
  ward: string;
  clusterKey: string;
  severity: number;
  modelSeverity: number;
  summary: string;
  citizenSummary: string;
  transcript: string;
  language: Lang;
  sentiment: string;
  photoObservation: string;
  hazard: boolean;
  status: TicketState;
  department: string;
  routingReason: string;
  emergency: boolean;
  slaHours: number;
  slaDueAt: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  objectUntil?: string;
  objections?: number;
  lifecycle: LifecycleEvent[];
  agentTrace: AgentStep[];
  updates: CitizenUpdate[];
  supporters: string[];
  hasPhoto: boolean;
  hasAudio: boolean;
  media: { audio?: string; image?: string; after?: string };
  verification?: Verification;
  redactions: number;
  hasContact: boolean;
  seed?: boolean;
  synthetic?: boolean;
  collaborators: string[];
  channel: "web_voice" | "live_agent" | "bulk_replay" | "seed";
}

export type MetricStep = "understand" | "route_agent" | "reply_agent" | "verify_fix" | "tts" | "live_turn" | "campaign_reply" | "campaign_synthesis";

export interface Metric {
  requestId: string;
  ticketId?: string;
  tenantId?: string;
  modality?: "audio" | "image" | "text" | "multimodal" | "live" | "other";
  language?: string;
  retryCount?: number;
  step: MetricStep;
  model: string;
  region: string;
  ttftMs: number | null;
  classifiedMs?: number | null;
  llmLatencyMs: number;
  e2eLatencyMs: number;
  armorMs: number | null;
  dlpMs: number | null;
  inputTokens: number;
  audioTokens: number;
  imageTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  costUsd: number;
  ok: boolean;
  synthetic?: boolean;
  createdAt: string;
}

export interface Campaign {
  id: string;
  title: string;
  goal: string;
  ward: string;
  status: "live" | "closed";
  createdAt: string;
  questions: Record<"en" | "hi" | "bn", string>;
  responseCount: number;
  demo?: boolean;
  synthesis?: Synthesis;
}
export interface CampaignResponse {
  id: string;
  campaignId: string;
  citizenHash: string;
  language: string;
  ward: string;
  transcript: string;
  summary: string;
  stance: "support" | "oppose" | "mixed" | "unclear";
  sentiment: string;
  asks: string[];
  createdAt: string;
  synthetic?: boolean;
}
export interface Theme { name: string; count: number; share: number; sentiment: string; example: string; recommendedAction: string }
export interface Synthesis { at: string; responses: number; themes: Theme[]; briefing: string; stance: Record<string, number>; languages: Record<string, number> }
