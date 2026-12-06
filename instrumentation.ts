/** Runs once when the server starts: read the tickets and metrics ahead of the first visitor, so nobody pays for the cold read. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.GOOGLE_CLOUD_PROJECT) return;
  const { listTickets, listMetrics } = await import("./lib/store");
  listTickets().catch(() => {}); listMetrics().catch(() => {});
}
