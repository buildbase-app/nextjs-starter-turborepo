/**
 * @cms/database - Constants
 *
 * This file exports constants that can be used in Edge Runtime
 * without importing Prisma Client or other Node.js-only modules.
 */

// Link constants
export {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  DEFAULT_KEY_LENGTH,
  MAX_KEY_LENGTH,
  KEY_PATTERN,
  MAX_TAGS_PER_LINK,
  ROOT_LINK_KEY,
  RESERVED_KEYS,
} from "./link/constants";
