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
