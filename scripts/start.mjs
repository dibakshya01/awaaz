// Production start that works in every shell (the old "NODE_ENV=production node server.mjs" fails on Windows).
process.env.NODE_ENV ||= "production";
await import("../server.mjs");
