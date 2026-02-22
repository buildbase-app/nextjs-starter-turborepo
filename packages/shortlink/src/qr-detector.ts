/**
 * Detect if a request came from scanning a QR code
 * Checks for the ?qr=1 parameter appended to QR code URLs
 * @param url - The request URL string
 * @returns true if the click originated from a QR code
 */
export function detectQr(url: string): boolean {
  if (!url) return false;

  try {
    const parsed = new URL(url);
    return parsed.searchParams.get("qr") === "1";
  } catch {
    return false;
  }
}
