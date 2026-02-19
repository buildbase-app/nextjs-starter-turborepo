import type { NextConfig } from "next";
import { resolve } from "path";

const nextConfig: NextConfig = {
  // Externalize packages that don't work well with bundlers
  serverExternalPackages: [
    "pino",
    "pino-pretty",
    "@prisma/client",
    ".prisma/client",
  ],
  transpilePackages: [
    "@cms/database",
    "@cms/cache",
    "@cms/shortlink",
    "@cms/env",
    "@cms/logger",
  ],
  // Required for Prisma in monorepo - tells Next.js where to find files in packages/
  outputFileTracingRoot: resolve(__dirname, "../.."),
  turbopack: {
    root: resolve(__dirname, "../.."),
  },
};

export default nextConfig;
