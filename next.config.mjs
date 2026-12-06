// Sent on every response. The app is never meant to be framed by another site; microphone, camera and
// location stay available to the app itself (voice reports, photos, "use my location").
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(self), geolocation=(self), payment=(), usb=()" },
];

/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  serverExternalPackages: ["@google-cloud/firestore", "@google-cloud/storage", "google-auth-library", "@google/adk"],
  async headers() {
    // Pictures and recorded prompts rarely change: let the browser keep them for a day instead of asking again on every page.
    const keep = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return [{ source: "/:path*", headers: securityHeaders }, ...["personas", "scenes", "prompts", "samples", "kit"].map((d) => ({ source: `/${d}/:file*`, headers: keep }))];
  },
};
