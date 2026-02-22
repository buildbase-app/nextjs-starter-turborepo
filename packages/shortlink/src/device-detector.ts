/**
 * Detect the device platform from a User-Agent string.
 * Used by the tracking app to resolve device-targeted short links.
 *
 * @returns "ios" | "android" | null
 */
export function detectDevice(userAgent: string): "ios" | "android" | null {
  if (!userAgent) return null;

  if (/iPhone|iPad|iPod/i.test(userAgent)) {
    return "ios";
  }

  if (/Android/i.test(userAgent)) {
    return "android";
  }

  return null;
}
