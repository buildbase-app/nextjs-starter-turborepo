/**
 * Advanced domain utilities
 * Domain validation, parsing, and comparison functions
 */

import { punyEncode } from "./punycode";

/**
 * Valid domain regex pattern
 * Matches: example.com, sub.example.com, example.co.uk
 */
export const validDomainRegex = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

/**
 * Valid slug/key regex pattern
 * Matches: alphanumeric and hyphens only
 */
export const validSlugRegex = /^[a-zA-Z0-9\-]+$/;

/**
 * Common second-level TLDs (e.g., .co.uk, .com.au)
 */
const SECOND_LEVEL_DOMAINS = new Set(["co", "com", "net", "org", "gov", "edu", "ac", "sch", "mil"]);

/**
 * Common country code TLDs
 */
const ccTLDs = new Set([
  "ac",
  "ad",
  "ae",
  "af",
  "ag",
  "ai",
  "al",
  "am",
  "ao",
  "aq",
  "ar",
  "as",
  "at",
  "au",
  "aw",
  "ax",
  "az",
  "ba",
  "bb",
  "bd",
  "be",
  "bf",
  "bg",
  "bh",
  "bi",
  "bj",
  "bl",
  "bm",
  "bn",
  "bo",
  "bq",
  "br",
  "bs",
  "bt",
  "bv",
  "bw",
  "by",
  "bz",
  "ca",
  "cc",
  "cd",
  "cf",
  "cg",
  "ch",
  "ci",
  "ck",
  "cl",
  "cm",
  "cn",
  "co",
  "cr",
  "cu",
  "cv",
  "cw",
  "cx",
  "cy",
  "cz",
  "de",
  "dj",
  "dk",
  "dm",
  "do",
  "dz",
  "ec",
  "ee",
  "eg",
  "eh",
  "er",
  "es",
  "et",
  "eu",
  "fi",
  "fj",
  "fk",
  "fm",
  "fo",
  "fr",
  "ga",
  "gb",
  "gd",
  "ge",
  "gf",
  "gg",
  "gh",
  "gi",
  "gl",
  "gm",
  "gn",
  "gp",
  "gq",
  "gr",
  "gs",
  "gt",
  "gu",
  "gw",
  "gy",
  "hk",
  "hm",
  "hn",
  "hr",
  "ht",
  "hu",
  "id",
  "ie",
  "il",
  "im",
  "in",
  "io",
  "iq",
  "ir",
  "is",
  "it",
  "je",
  "jm",
  "jo",
  "jp",
  "ke",
  "kg",
  "kh",
  "ki",
  "km",
  "kn",
  "kp",
  "kr",
  "kw",
  "ky",
  "kz",
  "la",
  "lb",
  "lc",
  "li",
  "lk",
  "lr",
  "ls",
  "lt",
  "lu",
  "lv",
  "ly",
  "ma",
  "mc",
  "md",
  "me",
  "mf",
  "mg",
  "mh",
  "mk",
  "ml",
  "mm",
  "mn",
  "mo",
  "mp",
  "mq",
  "mr",
  "ms",
  "mt",
  "mu",
  "mv",
  "mw",
  "mx",
  "my",
  "mz",
  "na",
  "nc",
  "ne",
  "nf",
  "ng",
  "ni",
  "nl",
  "no",
  "np",
  "nr",
  "nu",
  "nz",
  "om",
  "pa",
  "pe",
  "pf",
  "pg",
  "ph",
  "pk",
  "pl",
  "pm",
  "pn",
  "pr",
  "ps",
  "pt",
  "pw",
  "py",
  "qa",
  "re",
  "ro",
  "rs",
  "ru",
  "rw",
  "sa",
  "sb",
  "sc",
  "sd",
  "se",
  "sg",
  "sh",
  "si",
  "sj",
  "sk",
  "sl",
  "sm",
  "sn",
  "so",
  "sr",
  "ss",
  "st",
  "sv",
  "sx",
  "sy",
  "sz",
  "tc",
  "td",
  "tf",
  "tg",
  "th",
  "tj",
  "tk",
  "tl",
  "tm",
  "tn",
  "to",
  "tr",
  "tt",
  "tv",
  "tw",
  "tz",
  "ua",
  "ug",
  "um",
  "us",
  "uy",
  "uz",
  "va",
  "vc",
  "ve",
  "vg",
  "vi",
  "vn",
  "vu",
  "wf",
  "ws",
  "ye",
  "yt",
  "za",
  "zm",
  "zw",
]);

/**
 * Special apex domains (e.g., vercel.app, netlify.app)
 */
const SPECIAL_APEX_DOMAINS = new Set([
  "vercel.app",
  "netlify.app",
  "github.io",
  "gitlab.io",
  "herokuapp.com",
  "firebaseapp.com",
  "appspot.com",
]);

/**
 * Validate if a string is a valid domain name
 * @param domain - The domain to validate
 * @returns true if the domain is valid
 */
export function isValidDomain(domain: string): boolean {
  if (!domain || typeof domain !== "string") {
    return false;
  }
  return validDomainRegex.test(domain);
}

/**
 * Validate if a string is a valid slug/key
 * @param slug - The slug to validate
 * @returns true if the slug is valid
 */
export function isValidSlug(slug: string): boolean {
  if (!slug || typeof slug !== "string") {
    return false;
  }
  return validSlugRegex.test(slug);
}

/**
 * Get the apex domain (root domain) from a URL or domain string
 * Handles second-level TLDs (e.g., .co.uk) and special cases
 * @param url - The URL or domain string
 * @returns The apex domain or empty string if invalid
 */
export function getApexDomain(url: string): string {
  if (!url || typeof url !== "string") {
    return "";
  }

  let domain: string;
  try {
    // Replace any custom scheme with https://
    const normalizedUrl = url.replace(/^[a-zA-Z]+:\/\//, "https://");
    domain = new URL(normalizedUrl).hostname;
  } catch {
    // If URL parsing fails, try treating it as a domain
    if (url.includes(".") && !url.includes(" ")) {
      try {
        domain = new URL(`https://${url}`).hostname;
      } catch {
        return "";
      }
    } else {
      return "";
    }
  }

  // Special case: youtu.be -> youtube.com
  if (domain === "youtu.be") {
    return "youtube.com";
  }

  const parts = domain.split(".");
  if (parts.length > 2) {
    // Check if this is a second-level TLD (e.g., co.uk, com.au)
    const secondLast = parts[parts.length - 2] || "";
    const last = parts[parts.length - 1] || "";
    if (SECOND_LEVEL_DOMAINS.has(secondLast) && ccTLDs.has(last)) {
      // Return last 3 parts (e.g., example.co.uk)
      return parts.slice(-3).join(".");
    }
    // Check if it's a special apex domain (e.g., vercel.app)
    const lastTwo = parts.slice(-2).join(".");
    if (SPECIAL_APEX_DOMAINS.has(lastTwo)) {
      return lastTwo;
    }
    // Otherwise, it's a subdomain (e.g., sub.example.com)
    return parts.slice(-2).join(".");
  }
  // Normal domain (e.g., example.com)
  return domain;
}

/**
 * Get subdomain from a domain name
 * @param name - The full domain name (e.g., "sub.example.com")
 * @param apexName - The apex domain (e.g., "example.com")
 * @returns The subdomain (e.g., "sub") or null if no subdomain
 */
export function getSubdomain(name: string, apexName: string): string | null {
  if (!name || !apexName || name === apexName) {
    return null;
  }
  if (name.endsWith(`.${apexName}`)) {
    return name.slice(0, name.length - apexName.length - 1);
  }
  return null;
}

/**
 * Remove www. prefix from a domain
 * @param url - The URL or domain string
 * @returns The domain without www. prefix
 */
export function getDomainWithoutWWW(url: string): string {
  if (!url || typeof url !== "string") {
    return "";
  }

  let domain: string;
  try {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      domain = new URL(url).hostname;
    } else if (url.includes(".") && !url.includes(" ")) {
      domain = new URL(`https://${url}`).hostname;
    } else {
      return url;
    }
  } catch {
    return url;
  }

  return domain.replace(/^www\./, "");
}

/**
 * Normalize a domain (remove www, convert to lowercase, encode punycode)
 * @param domain - The domain to normalize
 * @returns The normalized domain
 */
export function normalizeDomainName(domain: string): string {
  if (!domain || typeof domain !== "string") {
    return "";
  }

  // Remove www. prefix
  const withoutWWW = getDomainWithoutWWW(domain);

  // Convert to lowercase
  const lowercased = withoutWWW.toLowerCase();

  // Encode punycode if needed
  try {
    // Split domain into parts and encode each part
    const parts = lowercased.split(".");
    return parts.map(part => punyEncode(part)).join(".");
  } catch {
    return lowercased;
  }
}

/**
 * Compare two domains (case-insensitive, punycode-aware)
 * @param domain1 - First domain
 * @param domain2 - Second domain
 * @returns true if domains are equal
 */
export function compareDomains(domain1: string, domain2: string): boolean {
  if (!domain1 || !domain2) {
    return false;
  }
  const normalized1 = normalizeDomainName(domain1);
  const normalized2 = normalizeDomainName(domain2);
  return normalized1 === normalized2;
}

/**
 * Extract domain from a URL
 * @param url - The URL
 * @returns The domain or empty string if invalid
 */
export function extractDomain(url: string): string {
  if (!url || typeof url !== "string") {
    return "";
  }
  try {
    const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
    return new URL(normalizedUrl).hostname;
  } catch {
    return "";
  }
}
