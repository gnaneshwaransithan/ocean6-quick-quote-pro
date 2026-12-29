import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    // Keep dev server artifacts isolated from `next build` (.next) so concurrent
    // or interleaved builds can never corrupt Webpack cache or server manifests.
    distDir: isDev ? ".next-dev" : ".next",
    devIndicators: false,
    poweredByHeader: false,
    reactStrictMode: true,
    images: {
      unoptimized: true,
    },
    webpack(config, { dev }) {
      if (dev && config.cache && typeof config.cache === "object" && config.cache.type === "filesystem") {
        // Avoid intermittent zlib gzip pack corruption ("invalid literal/length code"
        // / "too many length or distance symbols") in dev cache on Node 26+.
        config.cache.compression = false;
      }
      return config;
    },
    async headers() {
      return [
        {
          source: "/(.*)",
          headers: [
            { key: "X-Frame-Options", value: "DENY" },
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
            { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ],
        },
      ];
    },
  };
}
