import { GoogleAuth } from "google-auth-library";

const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });

/** Keyless REST call: Application Default Credentials (runtime SA on Cloud Run). */
export async function gcpPost<T>(url: string, body: unknown, project: string, timeoutMs = 4000): Promise<T> {
  const token = await auth.getAccessToken();
  const res = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "x-goog-user-project": project },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}
