/**
 * @cms/database - Edge-Safe Function Exports
 *
 * This file exports database functions without importing Prisma Client.
 * Use this export path when importing from Edge Runtime (middleware).
 *
 * Note: These functions still use Prisma internally, but by importing
 * them dynamically and using this separate export, we avoid bundling
 * Prisma for Edge Runtime.
 */

// Export link service functions (used in middleware)
export { getLinkByDomainKey, getLinkById, getLinkByIdPublic, getLinkByExternalId } from "./link";

// Export domain service functions (used in middleware)
export { getDomainBySlug } from "./domain";

// Export click event service functions (used in middleware)
export { recordClick } from "./click-event";

// Export fraud event service functions (used in middleware)
export { createFraudEvent } from "./fraud-event";
