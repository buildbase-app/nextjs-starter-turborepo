/**
 * Validate a URL string
 * @returns Object with valid flag and normalized URL
 */
export function validateUrl(url: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  if (!url || typeof url !== "string") {
    return { valid: false, normalized: "", error: "URL is required" };
  }

  const trimmed = url.trim();

  // Add protocol if missing
  let urlWithProtocol = trimmed;
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    urlWithProtocol = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(urlWithProtocol);
    // Must have a valid hostname
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return {
        valid: false,
        normalized: urlWithProtocol,
        error: "Invalid hostname",
      };
    }
    // URL constructor automatically handles punycode/IDN normalization:
    // new URL("https://münchen.de") → hostname is "xn--mnchen-3ya.de"
    // This is the standard behavior per the WHATWG URL spec.
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: urlWithProtocol,
      error: "Invalid URL format",
    };
  }
}

/**
 * Normalize a URL (ensure https, remove trailing slash for consistency)
 */
export function normalizeUrl(url: string): string {
  const { normalized } = validateUrl(url);
  return normalized;
}

/**
 * Check if a URL uses a non-http(s) scheme (e.g., mailto:, tel:, ftp:, custom://)
 * @returns true if the URL uses a custom (non-http/https) scheme
 */
export function isCustomScheme(url: string): boolean {
  if (!url || typeof url !== "string") {
    return false;
  }

  const trimmed = url.trim();

  // Check if the URL has a scheme at all
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/?\/?/);
  if (!schemeMatch) {
    return false;
  }

  const scheme = schemeMatch[1]?.toLowerCase();
  if (!scheme) {
    return false;
  }
  return scheme !== "http" && scheme !== "https";
}

/**
 * Get the punycode-encoded hostname for a URL with international characters.
 * Uses the URL constructor's built-in IDN/punycode support.
 */
export function getPunycodeHostname(url: string): string | null {
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    return parsed.hostname;
  } catch {
    return null;
  }
}

/**
 * Normalize a domain name to its punycode representation.
 * Useful for comparing domains with international characters.
 */
export function normalizeDomain(domain: string): string {
  try {
    const parsed = new URL(`https://${domain}`);
    return parsed.hostname;
  } catch {
    return domain.toLowerCase();
  }
}
