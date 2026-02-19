/**
 * Text truncation and formatting utilities.
 */

/**
 * Truncate text to a maximum length, appending an ellipsis if truncated.
 */
export function truncateText(text: string, maxLength: number, suffix = "..."): string {
  if (text.length <= maxLength) return text;
  const truncatedLength = maxLength - suffix.length;
  if (truncatedLength <= 0) return suffix.slice(0, maxLength);
  return text.slice(0, truncatedLength) + suffix;
}

/**
 * Truncate a URL for display purposes.
 * Removes protocol, trailing slash, and truncates if needed.
 */
export function truncateUrl(url: string, maxLength = 50): string {
  let display = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (display.startsWith("www.")) {
    display = display.slice(4);
  }
  return truncateText(display, maxLength);
}

/**
 * Generate a slug from text (lowercase, alphanumeric + hyphens).
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Capitalize the first letter of a string.
 */
export function capitalize(text: string): string {
  if (text.length === 0) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
