/** One JSON line per event, in the shape Cloud Logging reads (severity, message, then fields). */
export function logEvent(severity: "INFO" | "WARNING" | "ERROR", message: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ severity, message, ...fields });
  if (severity === "ERROR") console.error(line); else console.log(line);
}
/** Short reference shown to the person and written to the log, so a report of "it failed" can be traced. */
export const newRef = () => `ERR-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
