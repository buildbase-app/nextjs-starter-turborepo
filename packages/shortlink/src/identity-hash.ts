/**
 * Generate a SHA-256 identity hash from IP address and user-agent
 * Used for click deduplication (same identity = same hash)
 * @param ip - Client IP address
 * @param userAgent - Client user-agent string
 * @returns Hex-encoded SHA-256 hash
 */
export async function generateIdentityHash(
  ip: string,
  userAgent: string,
): Promise<string> {
  const data = `${ip}:${userAgent}`;

  // Use Web Crypto API (available in Node.js 18+ and Edge runtimes)
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest("SHA-256", dataBuffer);

  // Convert to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
