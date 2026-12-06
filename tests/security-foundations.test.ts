import { describe, expect, it, vi } from "vitest";
import { audioType, imageType } from "@/lib/form";
import { identicalMediaForbidden, policyTransition } from "@/lib/policy/engine";
import { DEFAULT_TENANT, resolveTenant } from "@/lib/tenant";
import { TOOL_REGISTRY, getToolMeta } from "@/lib/tools/registry";
import { crossModalConflicts } from "@/lib/security/gateway";

describe("audio sniffing", () => {
  it("accepts WAV by bytes", () => {
    const b = Buffer.alloc(16);
    b.write("RIFF", 0); b.write("WAVE", 8);
    expect(audioType(b)).toBe("audio/wav");
  });
  it("rejects HTML disguised as audio", () => {
    expect(audioType(Buffer.from("<html><script>alert(1)</script>"))).toBeNull();
  });
});

describe("confirm capability tokens", () => {
  it("binds tool, args, actor, tenant", async () => {
    process.env.SESSION_SECRET = "test-secret-for-confirm-tokens-32b";
    vi.resetModules();
    const mod = await import("@/lib/security/confirm");
    const args = { ticket_id: "AW-1", to: "InProgress" };
    const token = mod.issueConfirmToken({ tool: "move_ticket", args, actor: "officer", tenantId: "pilot" }, 1_000_000);
    expect(mod.verifyConfirmToken(token, { tool: "move_ticket", args, actor: "officer", tenantId: "pilot" }, 1_000_100)).toBeTruthy();
    expect(() => mod.verifyConfirmToken(token, { tool: "move_ticket", args: { ...args, to: "Resolved" }, actor: "officer", tenantId: "pilot" }, 1_000_100)).toThrow();
    expect(() => mod.verifyConfirmToken(undefined, { tool: "move_ticket", args, actor: "officer", tenantId: "pilot" })).toThrow();
    expect(mod.CONFIRM_REQUIRED.has("move_ticket")).toBe(true);
    expect(mod.hashArgs(args)).toBe(mod.hashArgs({ ...args }));
  });
});

describe("policy engine", () => {
  const ticket = { status: "Routed" } as never;
  it("forbids model transitions and Closed by officers", () => {
    expect(policyTransition(ticket, "InProgress", "model").allow).toBe(false);
    expect(policyTransition({ status: "InProgress" } as never, "Closed", "officer").allow).toBe(false);
    expect(policyTransition(ticket, "InProgress", "officer").allow).toBe(true);
  });
  it("rejects identical before/after buffers", () => {
    const b = Buffer.from([1, 2, 3, 4]);
    expect(identicalMediaForbidden(b, Buffer.from(b)).allow).toBe(false);
    expect(identicalMediaForbidden(b, Buffer.from([9, 9, 9, 9])).allow).toBe(true);
  });
});

describe("tenant + registry", () => {
  it("defaults tenant to pilot", () => {
    expect(resolveTenant(null)).toBe(DEFAULT_TENANT);
    expect(resolveTenant({ tenantId: "kolkata-south" } as never)).toBe("kolkata-south");
  });
  it("registers move_ticket as confirm-required", () => {
    expect(getToolMeta("move_ticket")?.requiresConfirm).toBe(true);
    expect(TOOL_REGISTRY.length).toBeGreaterThan(10);
  });
});

describe("cross-modal conflicts", () => {
  it("flags ward and photo mismatches", () => {
    expect(crossModalConflicts({ noteWard: "Behala", imageWardHint: "Gariahat" })).toContain("ward_mismatch");
    expect(crossModalConflicts({ photoMatchesReport: "no" })).toContain("photo_mismatch");
  });
});

describe("image magic bytes still hold", () => {
  it("rejects script as jpeg", () => expect(imageType(Buffer.from("<script>"))).toBeNull());
});
