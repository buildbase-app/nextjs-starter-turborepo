import { describe, it, expect } from "vitest";
import { buildTargetUrl } from "../utm-builder";

describe("buildTargetUrl", () => {
  it("returns base URL unchanged when no UTM params provided", () => {
    const url = buildTargetUrl("https://example.com", {});
    expect(url).toBe("https://example.com");
  });

  it("returns base URL unchanged when all params are null/undefined", () => {
    const url = buildTargetUrl("https://example.com", {
      source: null,
      medium: null,
      campaign: null,
      term: null,
      content: null,
    });
    expect(url).toBe("https://example.com");
  });

  it("appends utm_source", () => {
    const url = buildTargetUrl("https://example.com", { source: "newsletter" });
    expect(url).toContain("utm_source=newsletter");
  });

  it("appends utm_medium", () => {
    const url = buildTargetUrl("https://example.com", { medium: "email" });
    expect(url).toContain("utm_medium=email");
  });

  it("appends utm_campaign", () => {
    const url = buildTargetUrl("https://example.com", { campaign: "launch" });
    expect(url).toContain("utm_campaign=launch");
  });

  it("appends utm_term", () => {
    const url = buildTargetUrl("https://example.com", { term: "shortlink" });
    expect(url).toContain("utm_term=shortlink");
  });

  it("appends utm_content", () => {
    const url = buildTargetUrl("https://example.com", { content: "hero-cta" });
    expect(url).toContain("utm_content=hero-cta");
  });

  it("appends all UTM params at once", () => {
    const url = buildTargetUrl("https://example.com/page", {
      source: "google",
      medium: "cpc",
      campaign: "spring_sale",
      term: "shoes",
      content: "ad1",
    });
    expect(url).toContain("utm_source=google");
    expect(url).toContain("utm_medium=cpc");
    expect(url).toContain("utm_campaign=spring_sale");
    expect(url).toContain("utm_term=shoes");
    expect(url).toContain("utm_content=ad1");
  });

  it("preserves existing query params on base URL", () => {
    const url = buildTargetUrl("https://example.com?ref=header", { source: "email" });
    expect(url).toContain("ref=header");
    expect(url).toContain("utm_source=email");
  });

  it("returns empty base URL unchanged", () => {
    const url = buildTargetUrl("", { source: "email" });
    expect(url).toBe("");
  });

  it("skips params that are empty strings", () => {
    const url = buildTargetUrl("https://example.com", { source: "", medium: "email" });
    expect(url).not.toContain("utm_source");
    expect(url).toContain("utm_medium=email");
  });

  it("returns base URL unchanged for malformed URL (no throw)", () => {
    const url = buildTargetUrl("not-a-url", { source: "test" });
    expect(url).toBe("not-a-url");
  });

  it("URL-encodes special characters in params", () => {
    const url = buildTargetUrl("https://example.com", { campaign: "spring sale 2026" });
    expect(url).toContain("spring+sale+2026");
  });
});
