import type { NextConfig } from "next";

// Sent with every response. A strict Content-Security-Policy is deliberately
// not set here yet: Next.js needs per-request nonces for it (see
// node_modules/next/dist/docs/app/guides/content-security-policy.md) and it is
// worth doing once the upload and signature screens exist to test against.
const securityHeaders = [
  // The portal is never embedded; this blocks clickjacking of approve/sign buttons.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Onboarding links carry a token in the URL; never leak it to other sites.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "geolocation=(), microphone=(), payment=()" },
  // Ignored by browsers over plain http, so harmless on localhost.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
