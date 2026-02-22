import { describe, it, expect } from "vitest";
import { detectDevice } from "../device-detector";

const IOS_UAS = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
  "Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15",
  "Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)",
];

const ANDROID_UAS = [
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36",
  "Mozilla/5.0 (Linux; Android 12; Samsung Galaxy) AppleWebKit/537.36",
  "Mozilla/5.0 (Android 11; Mobile; rv:109.0) Gecko/109.0 Firefox/109.0",
];

const DESKTOP_UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
];

describe("detectDevice", () => {
  describe("iOS detection", () => {
    it.each(IOS_UAS)("detects iOS for: %s", (ua) => {
      expect(detectDevice(ua)).toBe("ios");
    });
  });

  describe("Android detection", () => {
    it.each(ANDROID_UAS)("detects Android for: %s", (ua) => {
      expect(detectDevice(ua)).toBe("android");
    });
  });

  describe("Desktop (returns null)", () => {
    it.each(DESKTOP_UAS)("returns null for desktop: %s", (ua) => {
      expect(detectDevice(ua)).toBeNull();
    });
  });

  it("returns null for empty string", () => {
    expect(detectDevice("")).toBeNull();
  });

  it("is case-insensitive for iPhone", () => {
    expect(detectDevice("mozilla/5.0 (iphone; cpu)")).toBe("ios");
  });

  it("is case-insensitive for Android", () => {
    expect(detectDevice("mozilla/5.0 (android 13; mobile)")).toBe("android");
  });

  it("prioritises iOS over Android if both appear (unlikely but safe)", () => {
    // iPhone pattern should match first in the code
    const ua = "iPhone Android";
    expect(detectDevice(ua)).toBe("ios");
  });
});
