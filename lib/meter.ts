/** Spending a model call. Visitors share a small daily allowance; reviewers draw from their own pool. Per-tenant caps apply when tenantId is known. */
import { rateLimit, unhit } from "./http";
import { hasPass } from "./pass";
import { session } from "./auth";
import { resolveTenant } from "./tenant";
import { HttpError, releaseDailySlot, takeDailySlot, takeTenantDailySlot, type Budget } from "./store";

const PER_VISITOR: Record<Budget, number> = { report: 4, live: 2, campaign: 4, officer: 2, speech: 12, mail: 2 };
const FULL = "You have used today's open demo allowance. Reviewers: open the access link from our submission, or enter the access code on the login page.";
const TENANT_FULL = "This municipality has reached today's model-call budget. Try again tomorrow or contact your admin.";

export async function spend(req: Request, budget: Budget) {
  const pass = hasPass(req);
  if (!pass) {
    try { rateLimit(req, `visitor-${budget}`, PER_VISITOR[budget], 86_400_000); } catch { throw new HttpError(429, FULL); }
  }
  const tenantId = resolveTenant(session(req));
  if (!(await takeTenantDailySlot(tenantId, budget))) throw new HttpError(429, TENANT_FULL);
  if (!(await takeDailySlot(budget, pass))) throw new HttpError(429, pass ? "The demo has reached today's limit" : FULL);
}

/** Hands the slot back when we only asked a follow-up question. Limited, so it cannot become a free loop. */
export async function refund(req: Request, budget: Budget) {
  try { rateLimit(req, `refund-${budget}`, 6, 86_400_000); } catch { return; }
  if (!hasPass(req)) unhit(req, `visitor-${budget}`);
  await releaseDailySlot(budget, hasPass(req)).catch(() => {});
}
