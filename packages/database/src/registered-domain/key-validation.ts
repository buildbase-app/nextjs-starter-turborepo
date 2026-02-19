import { getRegisteredDomain } from "./get-registered-domain";
import { RESERVED_KEYS } from "../link/constants";

/**
 * Check if a key is allowed for a specific domain.
 * Returns { allowed: boolean, reason?: string }
 */
export async function isKeyAllowed(domain: string, key: string): Promise<{ allowed: boolean; reason?: string }> {
  const normalizedKey = key.toLowerCase();

  // Check global reserved keys
  if (RESERVED_KEYS.has(normalizedKey)) {
    return { allowed: false, reason: "This key is reserved" };
  }

  // Check registered domain rules
  const domainConfig = await getRegisteredDomain(domain);
  if (!domainConfig) return { allowed: true };

  if (domainConfig.isBlocked) {
    return { allowed: false, reason: "This domain has been blocked" };
  }

  // Check domain-specific reserved keys
  if (domainConfig.reservedKeys.some(k => k.toLowerCase() === normalizedKey)) {
    return { allowed: false, reason: "This key is reserved for this domain" };
  }

  // Check blocked/blacklisted keys
  if (domainConfig.blockedKeys.some(k => k.toLowerCase() === normalizedKey)) {
    return { allowed: false, reason: "This key has been blocked" };
  }

  // Check blocked extensions
  const ext = key.includes(".") ? key.substring(key.lastIndexOf(".")).toLowerCase() : "";
  if (ext && domainConfig.blockedExtensions.some(e => e.toLowerCase() === ext)) {
    return { allowed: false, reason: `Keys with ${ext} extension are not allowed` };
  }

  // Check key prefix restrictions
  if (domainConfig.allowedKeyPrefixes.length > 0) {
    const hasAllowedPrefix = domainConfig.allowedKeyPrefixes.some(prefix =>
      normalizedKey.startsWith(prefix.toLowerCase())
    );
    if (!hasAllowedPrefix) {
      return { allowed: false, reason: "Key must start with an allowed prefix" };
    }
  }

  return { allowed: true };
}
