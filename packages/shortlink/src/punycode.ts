/**
 * Punycode encoding/decoding utilities
 * Explicit punycode handling for international domain names and keys
 */

import * as punycodeHelper from "punycode";

/**
 * Decode a punycode string to Unicode
 * @param str - The punycode-encoded string (e.g., "xn--mnchen-3ya")
 * @returns The Unicode string (e.g., "münchen") or original string if invalid
 */
export function punycode(str?: string | null): string {
  if (typeof str !== "string" || !str) {
    return "";
  }
  try {
    return punycodeHelper.toUnicode(str);
  } catch {
    return str;
  }
}

/**
 * Encode a Unicode string to punycode
 * @param str - The Unicode string (e.g., "münchen")
 * @returns The punycode-encoded string (e.g., "xn--mnchen-3ya") or original string if invalid
 */
export function punyEncode(str?: string | null): string {
  if (typeof str !== "string" || !str) {
    return "";
  }
  try {
    return punycodeHelper.toASCII(str);
  } catch {
    return str;
  }
}

/**
 * Check if a string contains non-ASCII characters
 * @param str - The string to check
 * @returns true if the string contains non-ASCII characters
 */
export function hasNonASCII(str: string): boolean {
  return /[^\x00-\x7F]/.test(str);
}

/**
 * Encode a domain name to punycode if it contains non-ASCII characters
 * @param domain - The domain name
 * @returns The punycode-encoded domain or original if no encoding needed
 */
export function encodeDomain(domain: string): string {
  if (!domain) {
    return "";
  }
  if (!hasNonASCII(domain)) {
    return domain.toLowerCase();
  }
  try {
    // Split domain into parts and encode each part
    const parts = domain.split(".");
    return parts.map(part => punyEncode(part)).join(".");
  } catch {
    return domain.toLowerCase();
  }
}

/**
 * Decode a punycode-encoded domain name to Unicode
 * @param domain - The punycode-encoded domain
 * @returns The Unicode domain or original if no decoding needed
 */
export function decodeDomain(domain: string): string {
  if (!domain) {
    return "";
  }
  try {
    // Split domain into parts and decode each part
    const parts = domain.split(".");
    return parts.map(part => punycode(part)).join(".");
  } catch {
    return domain;
  }
}
