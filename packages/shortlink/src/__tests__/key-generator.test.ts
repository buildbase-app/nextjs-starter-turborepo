import { describe, it, expect } from "vitest";
import { generateKey } from "../key-generator";

describe("generateKey", () => {
  it("returns a string of default length 7", () => {
    const key = generateKey();
    expect(typeof key).toBe("string");
    expect(key).toHaveLength(7);
  });

  it("returns a string of the specified length", () => {
    expect(generateKey(4)).toHaveLength(4);
    expect(generateKey(10)).toHaveLength(10);
    expect(generateKey(20)).toHaveLength(20);
  });

  it("only contains alphanumeric characters", () => {
    for (let i = 0; i < 50; i++) {
      expect(generateKey(12)).toMatch(/^[A-Za-z0-9]+$/);
    }
  });

  it("generates unique keys across many calls", () => {
    const keys = new Set(Array.from({ length: 1000 }, () => generateKey()));
    // Extremely low probability of collision over 1000 default-length keys
    expect(keys.size).toBeGreaterThan(990);
  });

  it("handles length 1", () => {
    const key = generateKey(1);
    expect(key).toHaveLength(1);
    expect(key).toMatch(/^[A-Za-z0-9]$/);
  });
});
