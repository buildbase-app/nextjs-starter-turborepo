import { describe, it, expect } from "vitest";
import { selectVariant } from "../variant-selector";
import type { TestVariant } from "../variant-selector";

const VARIANTS_50_50: TestVariant[] = [
  { url: "https://example.com/a", percentage: 50 },
  { url: "https://example.com/b", percentage: 50 },
];

const VARIANTS_70_30: TestVariant[] = [
  { url: "https://example.com/control", percentage: 70 },
  { url: "https://example.com/variant", percentage: 30 },
];

const VARIANTS_100: TestVariant[] = [
  { url: "https://example.com/only", percentage: 100 },
];

describe("selectVariant", () => {
  it("returns null for empty variants array", () => {
    expect(selectVariant([], "abc123")).toBeNull();
  });

  it("always returns the single 100% variant", () => {
    const hashes = ["00000000", "ffffffff", "12345678", "abcdef01"];
    for (const hash of hashes) {
      expect(selectVariant(VARIANTS_100, hash)).toEqual(VARIANTS_100[0]);
    }
  });

  it("returns a variant object (not null) for valid inputs", () => {
    const result = selectVariant(VARIANTS_50_50, "deadbeef00000000");
    expect(result).not.toBeNull();
    expect(result).toHaveProperty("url");
    expect(result).toHaveProperty("percentage");
  });

  it("is deterministic — same hash always returns same variant", () => {
    const hash = "1a2b3c4d";
    const first = selectVariant(VARIANTS_50_50, hash);
    for (let i = 0; i < 20; i++) {
      expect(selectVariant(VARIANTS_50_50, hash)).toEqual(first);
    }
  });

  it("distributes roughly 70/30 across a range of buckets", () => {
    let controlCount = 0;
    let variantCount = 0;

    // Test all 100 possible buckets (0-99) by constructing hashes that hit each
    // We use the bucket formula: parseInt(hash.slice(0,8), 16) % 100
    for (let bucket = 0; bucket < 100; bucket++) {
      // Construct a hash where first 8 hex chars decode to a number giving this bucket
      // bucket = hexNum % 100, so just use bucket itself padded to 8 chars
      const hash = bucket.toString(16).padStart(8, "0");
      const result = selectVariant(VARIANTS_70_30, hash);
      if (result?.url.includes("control")) controlCount++;
      else variantCount++;
    }

    // Buckets 0–69 → control (70), 70–99 → variant (30)
    expect(controlCount).toBe(70);
    expect(variantCount).toBe(30);
  });

  it("handles three-way split correctly", () => {
    const threeWay: TestVariant[] = [
      { url: "https://a.com", percentage: 33 },
      { url: "https://b.com", percentage: 33 },
      { url: "https://c.com", percentage: 34 },
    ];

    // bucket < 33 → a, 33..65 → b, 66..99 → c
    const hashA = "00000020"; // parseInt("00000020", 16) = 32; 32 % 100 = 32 → a
    const hashB = "00000021"; // 33 % 100 = 33 → b
    const hashC = "00000042"; // 66 % 100 = 66 → c

    expect(selectVariant(threeWay, hashA)?.url).toBe("https://a.com");
    expect(selectVariant(threeWay, hashB)?.url).toBe("https://b.com");
    expect(selectVariant(threeWay, hashC)?.url).toBe("https://c.com");
  });

  it("returns last variant as fallback for edge-case bucket 99", () => {
    // bucket 99 is last valid bucket; with 70/30 it falls in variant (30%)
    const hash = "00000063"; // parseInt("00000063", 16) = 99; 99 % 100 = 99
    const result = selectVariant(VARIANTS_70_30, hash);
    expect(result?.url).toBe("https://example.com/variant");
  });
});
