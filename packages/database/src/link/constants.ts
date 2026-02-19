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
 * Reserved keys that cannot be used for short links.
 * Comprehensive list covering system routes, well-known files, and common paths.
 */
export const RESERVED_KEYS = new Set<string>([
  // System
  "_root",
  "api",
  "admin",
  "app",
  "internal",
  "cron",
  "health",
  "healthz",
  "status",

  // Auth
  "login",
  "register",
  "signup",
  "signin",
  "signout",
  "logout",
  "auth",
  "oauth",
  "sso",
  "callback",
  "verify",
  "reset",
  "forgot",
  "password",
  "invite",

  // User
  "dashboard",
  "settings",
  "profile",
  "account",
  "billing",
  "onboarding",
  "upgrade",
  "workspace",
  "workspaces",

  // Content
  "help",
  "support",
  "terms",
  "privacy",
  "about",
  "contact",
  "blog",
  "docs",
  "changelog",
  "pricing",
  "features",
  "home",

  // Well-known files
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "manifest.json",
  "sw.js",
  "service-worker.js",
  ".well-known",
  "_next",
  "_vercel",

  // Static
  "static",
  "public",
  "assets",
  "images",
  "img",
  "css",
  "js",
  "fonts",
  "media",

  // API / Webhooks
  "webhooks",
  "webhook",
  "track",
  "analytics",
  "events",
  "links",
  "domains",
  "tags",
  "folders",
  "customers",

  // Misc
  "new",
  "edit",
  "delete",
  "create",
  "update",
  "search",
  "embed",
  "share",
  "export",
  "import",
  "null",
  "undefined",
  "true",
  "false",
]);
