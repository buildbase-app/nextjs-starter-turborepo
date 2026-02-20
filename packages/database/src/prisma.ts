/**
 * @cms/database - Prisma Client Export
 *
 * Separate export for Prisma Client to avoid circular dependencies
 * and allow Edge Runtime code to avoid importing the main index.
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
