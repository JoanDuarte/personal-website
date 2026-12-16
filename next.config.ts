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
};

export default nextConfig;
