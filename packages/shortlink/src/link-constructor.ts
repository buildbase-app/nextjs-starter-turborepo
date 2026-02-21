/**
 * Link construction utilities
 * Builds short links with proper formatting, punycode support, and query parameters
 */

import { normalizeDomain } from "./url-validator";

export interface LinkConstructorOptions {
  domain: string;
  key?: string;
  pretty?: boolean;
  searchParams?: Record<string, string>;
}

/**
 * Construct a short link URL
 * @param options - Link construction options
 * @returns The constructed short link URL
 */
export function linkConstructor({ domain, key, pretty = false, searchParams }: LinkConstructorOptions): string {
  if (!domain) {
    return "";
  }

  // Normalize domain (handles punycode conversion)
  const normalizedDomain = normalizeDomain(domain);

  // Build base URL
  let url = `https://${normalizedDomain}`;

  // Add key if provided and not root
  if (key && key !== "_root") {
    // Encode key for URL (handles special characters)
    const encodedKey = encodeURIComponent(key);
    url += `/${encodedKey}`;
  }

  // Add search parameters if provided
  if (searchParams && Object.keys(searchParams).length > 0) {
    const search = new URLSearchParams();
    for (const [paramKey, paramValue] of Object.entries(searchParams)) {
      if (paramValue) {
        search.set(paramKey, paramValue);
      }
    }
    const queryString = search.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  // Return pretty format (without protocol) if requested
  return pretty ? url.replace(/^https?:\/\//, "") : url;
}

/**
 * Simple link constructor (domain + key only)
 * @param domain - The domain
 * @param key - The link key
 * @returns The constructed short link URL
 */
export function linkConstructorSimple({ domain, key }: { domain: string; key: string }): string {
  return linkConstructor({ domain, key });
}

/**
 * Parse a short link URL into its components
 * @param shortLink - The short link URL to parse
 * @returns Parsed link components or null if invalid
 */
export function parseShortLink(shortLink: string): {
  domain: string;
  key: string;
  searchParams: Record<string, string>;
} | null {
  try {
    const url = new URL(shortLink.startsWith("http") ? shortLink : `https://${shortLink}`);
    const pathParts = url.pathname.split("/").filter(Boolean);
    const domain = url.hostname.replace(/^www\./, "");
    const key = pathParts[0] || "_root";

    const searchParams: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      searchParams[key] = value;
    });

    return { domain, key, searchParams };
  } catch {
    return null;
  }
}
