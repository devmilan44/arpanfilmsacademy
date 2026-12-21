import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  cacheLife: {
    // Public content (courses, reels, reviews, settings). Admin saves clear the cache
    // instantly via updateTag, but only in the server process that handled the save —
    // hosts like Hostinger can run several processes, and the same database may be
    // edited from another deployment. A short life makes every process pick up the
    // change within ~30 seconds instead of hours.
    content: { stale: 30, revalidate: 30, expire: 3600 },
  },
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Hostinger's build sandbox blocks loopback TCP, so run Turbopack's
    // loader/PostCSS plugins (Tailwind) in worker threads instead.
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      // Course renamed: "YouTube & Documentary Editing" → "YouTube Story Editing".
      {
        source: "/courses/youtube-documentary-editing",
        destination: "/courses/youtube-story-editing",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
