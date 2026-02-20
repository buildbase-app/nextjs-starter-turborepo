/**
 * @cms/database - Prisma Client Export
 *
 * Separate export for Prisma Client to avoid circular dependencies
 * and allow Edge Runtime code to avoid importing the main index.
 *
 * IMPORTANT: Prisma does not work in Edge Runtime. Functions that use
 * this prisma client should only be called from Node.js runtime
 * (API routes, Server Actions, Server Components, etc.).
 */

import { env, isDevelopment } from "@cms/env";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: isDevelopment() ? ["query", "error", "warn"] : ["error"],
  });

if (isDevelopment()) globalForPrisma.prisma = prisma;
