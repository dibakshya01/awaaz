import { describe, expect, it, vi } from "vitest";
import { checkPasscode } from "@/lib/auth";
import { hashPassword, issueSession, readSession, verifyPassword } from "@/lib/session";
import { centre, cluster } from "@/lib/campaigns";
import { imageType } from "@/lib/form";
import { canTransition, OFFICER_STATES, settle, TRANSITIONS } from "@/lib/lifecycle";
import { costUsd } from "@/lib/pricing";
import { hydrate } from "@/lib/store";
import { officerView } from "@/lib/views";
import { clusterFrequency, clusterKey, priorityScore, rank } from "@/lib/priority";
import { localRedact } from "@/lib/safety";
import { percentile } from "@/lib/stats";
import { downsample } from "@/lib/client";

const now = Date.parse("2026-12-05T12:00:00Z");
const t = (o: object) => ({ clusterKey: "road|pothole|gariahat", status: "Routed" as const, createdAt: "2026-12-04T00:00:00Z", severity: 3, supporters: [] as string[], ...o });

describe("priority engine", () => {
  it("is severity x ln(1 + frequency)", () => {
    expect(priorityScore(4, 1)).toBeCloseTo(4 * Math.log(2), 2);
    expect(priorityScore(5, 0)).toBe(0);
  });
  it("counts open reports and supporters inside the window only", () => {
    const f = clusterFrequency([t({}), t({ supporters: ["a", "b"] }), t({ status: "Closed" }), t({ createdAt: "2026-09-01T00:00:00Z" })], now);
    expect(f.get("road|pothole|gariahat")).toBe(4);
  });
  it("ranks a frequent moderate issue above a lone severe one when the maths says so", () => {
    const many = Array.from({ length: 9 }, () => t({}));
    const lone = t({ clusterKey: "x", severity: 4 });
    expect(rank([lone, ...many], now)[0].clusterKey).toBe("road|pothole|gariahat");
  });
  it("counts a person once, however often they file or support", () => {
    const f = clusterFrequency([t({ citizenHash: "p" }), t({ citizenHash: "p" }), t({ citizenHash: "q", supporters: ["p"] }), t({ createdAt: "2026-09-01T00:00:00Z", supporters: ["r"] })], now);
    expect(f.get("road|pothole|gariahat")).toBe(3);
  });
  it("builds stable cluster keys", () => expect(clusterKey("road", "pothole", "Park Street")).toBe("road|pothole|park-street"));
});

describe("officer view", () => {
  it("survives a typed report that was stored without media", () => {
    const stored = { id: "AW-1", clusterKey: "x", status: "Routed" as const, severity: 3, createdAt: "2026-12-05T00:00:00Z" };
    expect(officerView({ ...hydrate(stored), frequency: 1, priorityScore: 2 }).hasStoredPhoto).toBe(false);
  });
});

describe("closing a ticket", () => {
  const base = { status: "Resolved" as const, lifecycle: [], emergency: true, resolvedAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" };
  const settled = (at: string) => settle(base as never, Date.parse(at)) as { status: string; lifecycle: { by: string }[] };
  it("stays open to objection for 48 hours after the official closes it", () => expect(settled("2026-12-02T23:00:00Z").status).toBe("Resolved"));
  it("becomes final on its own once the window lapses", () => { const t = settled("2026-12-03T00:00:00Z"); expect(t.status).toBe("Closed"); expect(t.lifecycle.at(-1)?.by).toBe("auto"); });
});

describe("ticket state machine", () => {
  it("walks the closed loop", () => { expect(canTransition("New", "Routed")).toBe(true); expect(canTransition("Resolved", "Closed")).toBe(true); expect(canTransition("Resolved", "InProgress")).toBe(true); expect(OFFICER_STATES).not.toContain("Closed"); });
  it("refuses shortcuts", () => { expect(canTransition("New", "Resolved")).toBe(false); expect(TRANSITIONS.Closed).toEqual([]); });
  it("refuses New→InProgress, New→Closed, Routed→Resolved, Routed→Closed", () => {
    expect(canTransition("New", "InProgress")).toBe(false);
    expect(canTransition("New", "Closed")).toBe(false);
    expect(canTransition("Routed", "Resolved")).toBe(false);
    expect(canTransition("Routed", "Closed")).toBe(false);
  });
  it("refuses leaving Closed", () => {
    expect(canTransition("Closed", "New")).toBe(false);
    expect(canTransition("Closed", "Routed")).toBe(false);
    expect(canTransition("Closed", "InProgress")).toBe(false);
    expect(canTransition("Closed", "Resolved")).toBe(false);
  });
  it("allows officer-facing states only through InProgress and Resolved", () => {
    expect(OFFICER_STATES).toEqual(["Routed", "InProgress", "Resolved"]);
    expect(OFFICER_STATES).not.toContain("New");
  });
});

describe("sessions and passwords", () => {
  const who = { role: "citizen" as const, account: "a", citizen: "c", name: "n", org: "" };
  it("accepts only an unexpired, correctly signed session", () => {
    const tok = issueSession(who, "s3cret", now);
    expect(readSession(tok, "s3cret", now)?.citizen).toBe("c");
    expect(readSession(tok, "other", now)).toBeNull();
    expect(readSession(tok, "s3cret", now + 8 * 86_400_000)).toBeNull();
    const forged = Buffer.from(JSON.stringify({ ...who, role: "officer", exp: now + 1e9 })).toString("base64url") + "." + tok.split(".")[1];
    expect(readSession(forged, "s3cret", now)).toBeNull();
    expect(readSession(undefined, "s3cret", now)).toBeNull();
  });
  it("stores passwords only as salted scrypt hashes", async () => {
    const { salt, hash } = await hashPassword("correct horse");
    expect(hash).not.toContain("correct");
    expect(await verifyPassword("correct horse", salt, hash)).toBe(true);
    expect(await verifyPassword("wrong horse", salt, hash)).toBe(false);
  });
  it("never accepts a passcode when none is configured", () => expect(checkPasscode("")).toBe(false));
});

describe("uploads", () => {
  it("trusts bytes, not the claimed type", () => {
    expect(imageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0]))).toBe("image/jpeg");
    expect(imageType(Buffer.from("<html><script>alert(1)</script>"))).toBeNull();
  });
});

describe("reviewer pass", () => {
  it("is honoured only when signed and in date", async () => {
    process.env.JUDGE_PASS = "open-sesame";
    vi.resetModules();
    const { passCookie, hasPass, PASS_UNTIL } = await import("@/lib/pass");
    const cookie = passCookie("s", now).split(";")[0];
    const req = (c: string) => new Request("https://x/", { headers: { cookie: c } });
    expect(hasPass(req(cookie), "s", now)).toBe(true);
    expect(hasPass(req(cookie), "other", now)).toBe(false);
    expect(hasPass(req(cookie), "s", PASS_UNTIL + 1)).toBe(false);
    expect(hasPass(req(""), "s", now)).toBe(false);
    delete process.env.JUDGE_PASS;
  });
});

describe("who may be emailed", () => {
  it("reaches strangers only for reviewers, and only with our own mailbox", async () => {
    vi.resetModules();
    process.env.EMAIL_ALLOWLIST = "me@example.com";
    let m = await import("@/lib/mailer");
    expect(m.mayEmail("ME@example.com", false)).toBe(true);
    expect(m.mayEmail("other@example.com", true)).toBe(false);
    vi.resetModules();
    process.env.SMTP_USER = "box@example.com"; process.env.SMTP_PASSWORD = "abcd efgh";
    m = await import("@/lib/mailer");
    expect(m.mayEmail("other@example.com", true)).toBe(true);
    expect(m.mayEmail("other@example.com", false)).toBe(false);
    delete process.env.EMAIL_ALLOWLIST; delete process.env.SMTP_USER; delete process.env.SMTP_PASSWORD;
  });
});

describe("privacy backstop", () => {
  it("removes phone numbers in Latin and Devanagari digits, emails and Aadhaar-like ids", () => {
    expect(localRedact("call 98300 12345 or a.b@x.in")).toBe("call [PHONE_NUMBER] or [EMAIL_ADDRESS]");
    expect(localRedact("नंबर ९८३००१२३४५ है")).toContain("[PHONE_NUMBER]");
    expect(localRedact("id 1234 5678 9012")).toContain("[ID_NUMBER]");
    expect(localRedact("ward 63, 3 days")).toBe("ward 63, 3 days");
  });
});

describe("metrics", () => {
  it("uses nearest-rank percentiles", () => { expect(percentile([5, 1, 3, 2, 4], 50)).toBe(3); expect(percentile([1, 2], 95)).toBe(2); expect(percentile([], 50)).toBeNull(); });
  it("prices by modality at the regional rate", () => {
    expect(costUsd({ inputTokens: 1_000_000, audioTokens: 0, imageTokens: 0, outputTokens: 0, thoughtTokens: 0 }, "gemini-3.5-flash-lite", "asia-south1")).toBeCloseTo(0.33);
    expect(costUsd({ inputTokens: 1_000_000, audioTokens: 1_000_000, imageTokens: 0, outputTokens: 1_000_000, audioOutputTokens: 1_000_000, thoughtTokens: 0 }, "gemini-3.8-live", "asia-south1")).toBeCloseTo(15);
  });
});

describe("voice clustering and audio", () => {
  it("groups similar vectors, largest first", () => expect(cluster([[1, 0], [0, 1], [0.05, 1], [0, 0.9]])).toEqual([[1, 2, 3], [0]]));
  it("separates viewpoints that share a topic once the topic is removed", () => expect(cluster(centre([[9, 1, 0], [9, 0.9, 0], [9, 0, 1], [9, 0, 0.9], [9, 0, 1.1]]), 0.1)).toEqual([[2, 3, 4], [0, 1]]));
  it("downsamples 48 kHz to 16 kHz", () => expect(downsample(new Float32Array(4800).fill(0.5), 48000)).toHaveLength(1600));
});
