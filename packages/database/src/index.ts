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

export * from "@prisma/client";

// Export user service functions
export * from "./user";

// Export email template service functions
export * from "./email-template";

// Export email provider service functions
export * from "./email-provider";

// Export sent email service functions
export * from "./sent-email";

// Export asset repository and filters
export * from "./assets";

// Export asset service functions
export * from "./asset";

// Export folder service functions
export * from "./folder";

// Export tag service functions
export * from "./tag";

// Export newsletter subscriber service functions
export * from "./newsletter-subscriber";

// Export contact submission service functions
export * from "./contact-submission";

// Export link service functions
export * from "./link";

// Export link folder service functions
export * from "./link-folder";

// Export link tag service functions
export * from "./link-tag";

// Export link comment service functions
export * from "./link-comment";

// Export click event service functions
export * from "./click-event";

// Export domain service functions
export * from "./domain";

// Export customer service functions
export * from "./customer";

// Export lead event service functions
export * from "./lead-event";

// Export sale event service functions
export * from "./sale-event";

// Export UTM template service functions
export * from "./utm-template";

// Export webhook service functions
export * from "./webhook";

// Export fraud event service functions
export * from "./fraud-event";

// Export activity log service functions
export * from "./activity-log";

// Export registered domain service functions
export * from "./registered-domain";
