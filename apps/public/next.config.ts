import type { NextConfig } from "next";
import { resolve } from "path";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  transpilePackages: [
    "@cms/ui",
    "@cms/magicui",
    "@cms/components",
    "@cms/api-helpers",
    "@cms/utils",
    "@cms/helpers",
    "@cms/hooks-manager",
    "@cms/tanstack-query",
  ],
  turbopack: {
    root: resolve(__dirname, "../.."),
  },
};

export default nextConfig;
