import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The metadata image routes read these off disk at request time. Path joins
  // built from process.cwd() are invisible to build-time tracing, so they have
  // to be declared or they get left out of the deployed function bundles.
  outputFileTracingIncludes: {
    "/opengraph-image": ["./public/images/joan-avatar.jpg"],
    "/twitter-image": ["./public/images/joan-avatar.jpg"],
    "/apple-icon": ["./public/images/joan-avatar.jpg"],
  },
  // The root layout sits under app/[lang], so unmatched URLs need their own 404.
  experimental: { globalNotFound: true },
  // English keeps the plain URLs and is served from app/[lang] with lang "en";
  // Spanish is under /es. The lang cookie is set only by the EN/ES switch.
  async rewrites() {
    return [
      { source: "/", destination: "/en" },
      { source: "/writing/:slug", destination: "/en/writing/:slug" },
    ];
  },
  async redirects() {
    const es = [{ type: "cookie" as const, key: "lang", value: "es" }];
    const en = [{ type: "cookie" as const, key: "lang", value: "en" }];
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
      { source: "/", has: es, destination: "/es", permanent: false },
      { source: "/writing/:slug", has: es, destination: "/es/writing/:slug", permanent: false },
      { source: "/es", has: en, destination: "/", permanent: false },
      { source: "/es/writing/:slug", has: en, destination: "/writing/:slug", permanent: false },
    ];
  },
};

export default nextConfig;
