import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isOfficer, session } from "@/lib/auth";
import { hasPass } from "@/lib/pass";
import { fail, json } from "@/lib/http";
import { HttpError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function allow(req: Request) {
  if (isOfficer(req)) return true;
  if (hasPass(req)) return true;
  // Local/dev: allow when judge pass is unset so engineers can open /eval
  if (!process.env.JUDGE_PASS) return !!session(req) || process.env.NODE_ENV !== "production";
  return false;
}

export async function GET(req: Request) {
  try {
    if (!allow(req)) throw new HttpError(401, "Reviewer pass or officer session required");
    const url = new URL(req.url);
    const suite = url.searchParams.get("suite") || "scorecard";
    const root = join(process.cwd(), "evals/reports");
    const fixtureRoot = join(root, "fixtures");

    if (suite === "list") {
      const live = existsSync(root) ? readdirSync(root).filter((f) => f.endsWith("-latest.json")) : [];
      const fixtures = existsSync(fixtureRoot) ? readdirSync(fixtureRoot).filter((f) => f.endsWith(".json")) : [];
      return json({ live, fixtures });
    }

    const livePath = suite === "scorecard" ? join(root, "scorecard.json") : join(root, `${suite}-latest.json`);
    const fixturePath = join(fixtureRoot, suite === "scorecard" ? "scorecard.json" : `${suite}.json`);

    if (existsSync(livePath)) {
      return json({ source: "recorded_run", data: JSON.parse(readFileSync(livePath, "utf8")) });
    }
    if (existsSync(fixturePath)) {
      return json({ source: "fixture_historical", data: JSON.parse(readFileSync(fixturePath, "utf8")) });
    }
    throw new HttpError(404, "No evaluation report found for " + suite);
  } catch (e) {
    return fail(e);
  }
}
