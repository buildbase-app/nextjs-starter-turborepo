import type { NextConfig } from "next";
import { resolve } from "path";

const nextConfig: NextConfig = {
  // TypeScript errors should be fixed, not ignored
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
  // Externalize packages that don't work well with bundlers
  serverExternalPackages: [
    "pino",
    "pino-pretty",
    "@prisma/client",
    ".prisma/client",
    // App-specific external packages
    "newrelic",
    "@newrelic/security-agent",
    "thread-stream",
  ],
  transpilePackages: [
    // Core packages (standardized across all apps)
    "@cms/database",
    "@cms/cache",
    "@cms/shortlink",
    "@cms/env",
    "@cms/logger",
    // App-specific packages
    "@cms/ui",
    "@cms/magicui",
    "@cms/components",
    "@cms/api-helpers",
    "@cms/utils",
    "@cms/helpers",
    "@cms/hooks-manager",
    "@cms/tanstack-query",
  ],
  // Required for Prisma in monorepo - tells Next.js where to find files in packages/
  outputFileTracingRoot: resolve(__dirname, "../.."),
  turbopack: {
    root: resolve(__dirname, "../.."),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },
  // Content Security Policy headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data: https://fonts.gstatic.com",
              "connect-src 'self' https://api.console.buildbase.app https://storage.googleapis.com",
              "frame-src 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
