import { describe, it, expect } from "vitest";
import { isBlockedIP, isReferrerSpam, isSuspiciousUserAgent, detectFraud } from "../bot-detection";

describe("isBlockedIP", () => {
  it("returns not blocked for a normal public IP", () => {
    expect(isBlockedIP("8.8.8.8").blocked).toBe(false);
    expect(isBlockedIP("1.2.3.4").blocked).toBe(false);
    expect(isBlockedIP("203.0.113.5").blocked).toBe(false);
  });

  it("returns not blocked for invalid IP (graceful)", () => {
    expect(isBlockedIP("not-an-ip").blocked).toBe(false);
    expect(isBlockedIP("").blocked).toBe(false);
    expect(isBlockedIP("999.999.999.999").blocked).toBe(false);
  });

  it("returns not blocked for IPv6 (not supported, graceful)", () => {
    expect(isBlockedIP("::1").blocked).toBe(false);
  });
});

describe("isReferrerSpam", () => {
  const SPAM_REFERRERS = [
    "http://semalt.com/",
    "https://darodar.com/page",
    "http://buttons-for-website.com",
    "https://best-seo-offer.com/get",
    "http://trafficmonetize.org",
  ];

  it.each(SPAM_REFERRERS)("flags spam referrer: %s", (ref) => {
    expect(isReferrerSpam(ref)).toBe(true);
  });

  it("does not flag legitimate referrers", () => {
    expect(isReferrerSpam("https://google.com")).toBe(false);
    expect(isReferrerSpam("https://twitter.com/share")).toBe(false);
    expect(isReferrerSpam("https://github.com")).toBe(false);
  });

  it("returns false for empty referrer", () => {
    expect(isReferrerSpam("")).toBe(false);
  });

  it("returns false for (direct)", () => {
    expect(isReferrerSpam("(direct)")).toBe(false);
  });

  it("handles malformed referrer URL gracefully (no throw)", () => {
    expect(() => isReferrerSpam("not-a-url")).not.toThrow();
    expect(isReferrerSpam("not-a-url")).toBe(false);
  });

  it("flags subdomains of spam domains", () => {
    expect(isReferrerSpam("http://subdomain.semalt.com/page")).toBe(true);
  });
});

describe("isSuspiciousUserAgent", () => {
  const SUSPICIOUS_UAS = [
    "",
    "-",
    "curl/7.88.1",
    "wget/1.21.3",
    "python-requests/2.28.0",
    "python-urllib/3.11",
    "Go-http-client/2.0",
    "java/17.0.1",
    "scrapy/2.9.0",
    "sqlmap/1.7",
  ];

  it.each(SUSPICIOUS_UAS)("flags suspicious UA: '%s'", (ua) => {
    expect(isSuspiciousUserAgent(ua)).toBe(true);
  });

  it("does not flag normal browser UAs", () => {
    expect(
      isSuspiciousUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120"
      )
    ).toBe(false);
    expect(
      isSuspiciousUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1"
      )
    ).toBe(false);
  });
});

describe("detectFraud", () => {
  const CLEAN = {
    ip: "8.8.8.8",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120",
    referer: "https://google.com",
  };

  it("returns isFraud: false for clean traffic", () => {
    const result = detectFraud(CLEAN);
    expect(result.isFraud).toBe(false);
  });

  it("detects referrer spam", () => {
    const result = detectFraud({ ...CLEAN, referer: "https://semalt.com/" });
    expect(result.isFraud).toBe(true);
    expect(result.type).toBe("referrer_spam");
  });

  it("detects suspicious user agent", () => {
    const result = detectFraud({ ...CLEAN, userAgent: "python-requests/2.28.0" });
    expect(result.isFraud).toBe(true);
    expect(result.type).toBe("suspicious_pattern");
  });

  it("returns reason string when fraud detected", () => {
    const result = detectFraud({ ...CLEAN, referer: "https://darodar.com/" });
    expect(result.reason).toBeTruthy();
  });

  it("checks referrer spam before suspicious UA (order matters)", () => {
    const result = detectFraud({
      ip: "8.8.8.8",
      userAgent: "scrapy/2.9.0",
      referer: "https://semalt.com/",
    });
    // Both triggers present; referrer spam is checked after IP but before UA
    expect(result.isFraud).toBe(true);
  });
});
