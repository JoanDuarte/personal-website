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
  // Spanish is under /es. The lang cookie is set only by the EN/ES switch;
  // with lang=es the plain URLs open in Spanish. A /es link always opens in
  // Spanish, and clicking EN sets lang=en, which ends the redirect.
  // "/" is rewritten before the filesystem check: as a regular rewrite, Vercel
  // turned the router's RSC request for "/" into "/index.rsc", then back into
  // "/", and answered it with HTML, so every link back to the English landing
  // became a full page load.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/en" }],
      afterFiles: [
        { source: "/writing/:slug", destination: "/en/writing/:slug" },
        { source: "/familytree", destination: "/familytree.html" },
        { source: "/es/familytree", destination: "/es/familytree.html" },
      ],
    };
  },
  async redirects() {
    const es = [{ type: "cookie" as const, key: "lang", value: "es" }];
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
      { source: "/", has: es, destination: "/es", permanent: false },
      { source: "/writing/:slug", has: es, destination: "/es/writing/:slug", permanent: false },
      { source: "/familytree", has: es, destination: "/es/familytree", permanent: false },
    ];
  },
  async headers() {
    const headers = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:page(familytree|familytree\\.html)", headers },
      { source: "/es/:page(familytree|familytree\\.html)", headers },
    ];
  },
};

export default nextConfig;
