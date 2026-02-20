import type { NextConfig } from "next";
import { resolve } from "path";
import nextra from "nextra";

const withNextra = nextra({
  // Nextra 4.0 configuration
  // Content directory is at src/content
  // contentDirBasePath: "/content",
  latex: true, // Enable LaTeX support
  search: {
    codeblocks: false,
  },
});

const nextConfig: NextConfig = {
  // TypeScript errors should be fixed, not ignored
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
  // Externalize packages that don't work well with bundlers
  serverExternalPackages: ["pino", "pino-pretty", "@prisma/client", ".prisma/client"],
  transpilePackages: [
    // Core packages (standardized across all apps)
    "@cms/database",
    "@cms/cache",
    "@cms/shortlink",
    "@cms/env",
    "@cms/logger",
    // App-specific packages
    "nextra",
    "nextra-theme-docs",
  ],
  // Required for Prisma in monorepo - tells Next.js where to find files in packages/
  outputFileTracingRoot: resolve(__dirname, "../.."),
  turbopack: {
    root: resolve(__dirname, "../.."),
  },
  // Performance optimizations
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // Security headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default withNextra(nextConfig);
