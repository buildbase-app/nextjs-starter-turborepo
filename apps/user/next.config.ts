import type { NextConfig } from "next";
import { resolve } from "path";

const nextConfig: NextConfig = {
  // TypeScript errors should be fixed, not ignored
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
  // Externalize packages that don't work well with bundlers
  // These have native modules or test files that break Turbopack
  serverExternalPackages: ["pino", "pino-pretty", "newrelic", "@newrelic/security-agent", "thread-stream"],
  transpilePackages: [
    "@cms/ui",
    "@cms/magicui",
    "@cms/components",
    "@cms/api-helpers",
    "@cms/utils",
    "@cms/helpers",
    "@cms/hooks-manager",
    "@cms/tanstack-query",
    "@cms/sass-sdk",
    "@cms/env",
    "@cms/database",
  ],
  // Required for Prisma in monorepo - tells Next.js where to find files in packages/
  outputFileTracingRoot: resolve(__dirname, "../.."),
  turbopack: {
    root: resolve(__dirname, "../.."),
  },
};

export default nextConfig;
