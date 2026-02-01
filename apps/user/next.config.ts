import type { NextConfig } from "next";
import { resolve } from "path";

const nextConfig: NextConfig = {
  // TypeScript errors should be fixed, not ignored
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
  // Externalize packages that don't work well with bundlers
  // These have native modules or test files that break Turbopack
  serverExternalPackages: [
    "pino",
    "pino-pretty",
    "newrelic",
    "@newrelic/security-agent",
    "thread-stream",
    "@cms/storage",
    "@google-cloud/storage",
    "google-auth-library",
    "@aws-sdk/client-s3",
    "@aws-sdk/s3-request-presigner",
  ],
  transpilePackages: [
    "@cms/ui",
    "@cms/magicui",
    "@cms/components",
    "@cms/api-helpers",
    "@cms/utils",
    "@cms/helpers",
    "@cms/hooks-manager",
    "@cms/tanstack-query",
    "@cms/http-client",
    "@cms/database",
    "@cms/env",
    "@cms/sass-sdk",
    "@cms/redux",
    "@cms/dialog-manager",
    "@cms/logger",
    "@cms/database",
  ],
  // Required for Prisma in monorepo - tells Next.js where to find files in packages/
  outputFileTracingRoot: resolve(__dirname, "../.."),
  turbopack: {
    root: resolve(__dirname, "../.."),
  },
};

export default nextConfig;
