import { describe, it, expect } from "vitest";
import { validateUrl, normalizeUrl, isCustomScheme, normalizeDomain } from "../url-validator";

describe("validateUrl", () => {
  it("accepts valid https URL", () => {
    const result = validateUrl("https://example.com");
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("accepts valid http URL", () => {
    const result = validateUrl("http://example.com/path?foo=bar");
    expect(result.valid).toBe(true);
  });

  it("auto-prepends https when protocol is missing", () => {
    const result = validateUrl("example.com");
    expect(result.valid).toBe(true);
    expect(result.normalized).toContain("https://");
  });

  it("rejects empty string", () => {
    const result = validateUrl("");
    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it("rejects URL with no dot in hostname", () => {
    const result = validateUrl("https://localhost");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("hostname");
  });

  it("rejects clearly malformed URLs", () => {
    const result = validateUrl("not a url at all !!!");
    expect(result.valid).toBe(false);
  });

  it("normalizes URLs with paths and query params", () => {
    const result = validateUrl("https://example.com/path?a=1&b=2");
    expect(result.valid).toBe(true);
    expect(result.normalized).toContain("example.com");
  });

  it("trims whitespace before validating", () => {
    const result = validateUrl("  https://example.com  ");
    expect(result.valid).toBe(true);
  });

  it("returns normalized string even for invalid URLs", () => {
    const result = validateUrl("badurl!!!");
    expect(typeof result.normalized).toBe("string");
  });
});

describe("normalizeUrl", () => {
  it("returns normalized URL string", () => {
    const url = normalizeUrl("example.com");
    expect(url).toContain("https://");
    expect(url).toContain("example.com");
  });

  it("preserves query params in normalization", () => {
    const url = normalizeUrl("https://example.com?foo=bar");
    expect(url).toContain("foo=bar");
  });
});

describe("isCustomScheme", () => {
  it("returns false for https", () => {
    expect(isCustomScheme("https://example.com")).toBe(false);
  });

  it("returns false for http", () => {
    expect(isCustomScheme("http://example.com")).toBe(false);
  });

  it("returns true for mailto:", () => {
    expect(isCustomScheme("mailto:user@example.com")).toBe(true);
  });

  it("returns true for tel:", () => {
    expect(isCustomScheme("tel:+1234567890")).toBe(true);
  });

  it("returns true for custom app scheme", () => {
    expect(isCustomScheme("myapp://open/screen")).toBe(true);
  });

  it("returns false for empty string", () => {
    expect(isCustomScheme("")).toBe(false);
  });

  it("returns false for URL with no scheme", () => {
    expect(isCustomScheme("example.com")).toBe(false);
  });
});

describe("normalizeDomain", () => {
  it("lowercases a simple domain", () => {
    expect(normalizeDomain("Example.COM")).toBe("example.com");
  });

  it("returns hostname only (strips path)", () => {
    const result = normalizeDomain("example.com/path");
    expect(result).toBe("example.com");
  });

  it("handles domain with subdomain", () => {
    expect(normalizeDomain("Sub.Example.com")).toBe("sub.example.com");
  });

  it("falls back gracefully on invalid input", () => {
    const result = normalizeDomain("not_a_domain!!!");
    expect(typeof result).toBe("string");
  });
});
