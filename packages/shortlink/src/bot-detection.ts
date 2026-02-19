/**
 * Advanced bot detection: IP/CIDR blocklist + referrer spam checks
 */

/**
 * Known bot/spam IP CIDR ranges
 * These are commonly used by scrapers, spam bots, and automated tools
 */
const BLOCKED_IP_RANGES: Array<{ network: number; mask: number; label: string }> = [];

/**
 * Known referrer spam domains
 */
const REFERRER_SPAM_DOMAINS = new Set([
  "semalt.com",
  "buttons-for-website.com",
  "darodar.com",
  "best-seo-offer.com",
  "best-seo-solution.com",
  "get-free-traffic-now.com",
  "buy-cheap-online.info",
  "trafficmonetize.org",
  "traffic2money.com",
  "free-social-buttons.com",
  "webmonetizer.net",
  "floating-share-buttons.com",
  "event-tracking.com",
  "social-buttons.com",
  "4webmasters.org",
  "sitevaluation.org",
  "copyrightclaims.org",
]);

/**
 * Suspicious user agent patterns
 */
const SUSPICIOUS_UA_PATTERNS = [
  /^$/,
  /^-$/,
  /curl\//i,
  /wget\//i,
  /python-requests/i,
  /python-urllib/i,
  /go-http-client/i,
  /java\//i,
  /libwww-perl/i,
  /mechanize/i,
  /scrapy/i,
  /httpclient/i,
  /heritrix/i,
  /nikto/i,
  /sqlmap/i,
  /nmap/i,
  /masscan/i,
];

/**
 * Parse an IPv4 address to a 32-bit number
 */
function parseIPv4(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let result = 0;
  for (const part of parts) {
    const num = parseInt(part, 10);
    if (isNaN(num) || num < 0 || num > 255) return null;
    result = (result << 8) | num;
  }
  return result >>> 0; // Ensure unsigned
}

/**
 * Check if an IP is in any blocked CIDR range
 */
export function isBlockedIP(ip: string): { blocked: boolean; reason?: string } {
  const ipNum = parseIPv4(ip);
  if (ipNum === null) return { blocked: false };

  for (const range of BLOCKED_IP_RANGES) {
    if ((ipNum & range.mask) === range.network) {
      return { blocked: true, reason: `IP in blocked range: ${range.label}` };
    }
  }

  return { blocked: false };
}

/**
 * Check if a referrer is from a known spam domain
 */
export function isReferrerSpam(referer: string): boolean {
  if (!referer || referer === "(direct)") return false;
  try {
    const hostname = new URL(referer).hostname.toLowerCase();
    if (REFERRER_SPAM_DOMAINS.has(hostname)) return true;
    // Check if any spam domain is a suffix
    for (const spam of REFERRER_SPAM_DOMAINS) {
      if (hostname.endsWith(`.${spam}`)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Check if a user agent looks suspicious (automated tool/script)
 */
export function isSuspiciousUserAgent(ua: string): boolean {
  return SUSPICIOUS_UA_PATTERNS.some(pattern => pattern.test(ua));
}

/**
 * Comprehensive fraud check combining all detection methods
 */
export function detectFraud(params: { ip: string; userAgent: string; referer: string }): {
  isFraud: boolean;
  type?: string;
  reason?: string;
} {
  // Check blocked IP ranges
  const ipCheck = isBlockedIP(params.ip);
  if (ipCheck.blocked) {
    return { isFraud: true, type: "ip_blocklist", reason: ipCheck.reason };
  }

  // Check referrer spam
  if (isReferrerSpam(params.referer)) {
    return { isFraud: true, type: "referrer_spam", reason: `Spam referrer: ${params.referer}` };
  }

  // Check suspicious user agents
  if (isSuspiciousUserAgent(params.userAgent)) {
    return { isFraud: true, type: "suspicious_pattern", reason: `Suspicious UA: ${params.userAgent}` };
  }

  return { isFraud: false };
}
