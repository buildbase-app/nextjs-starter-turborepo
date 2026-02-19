/**
 * @cms/database - Link Constants
 */

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const DEFAULT_KEY_LENGTH = 7;
export const MAX_KEY_LENGTH = 100;
export const KEY_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const MAX_TAGS_PER_LINK = 20;
export const ROOT_LINK_KEY = "_root";

/**
 * Reserved keys that cannot be used for short links
 */
export const RESERVED_KEYS = new Set<string>([
  "_root",
  "api",
  "admin",
  "login",
  "register",
  "signup",
  "signin",
  "logout",
  "dashboard",
  "settings",
  "profile",
  "help",
  "support",
  "terms",
  "privacy",
  "about",
  "contact",
  "blog",
  "docs",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  ".well-known",
]);
