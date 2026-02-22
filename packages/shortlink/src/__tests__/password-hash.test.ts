import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "../password-hash";

describe("hashPassword", () => {
  it("returns a hex string of length 64 (SHA-256)", async () => {
    const hash = await hashPassword("mysecret");
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("is deterministic — same password always produces same hash", async () => {
    const hash1 = await hashPassword("hello123");
    const hash2 = await hashPassword("hello123");
    expect(hash1).toBe(hash2);
  });

  it("produces different hashes for different passwords", async () => {
    const hash1 = await hashPassword("password1");
    const hash2 = await hashPassword("password2");
    expect(hash1).not.toBe(hash2);
  });

  it("handles empty string", async () => {
    const hash = await hashPassword("");
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("handles unicode/emoji passwords", async () => {
    const hash = await hashPassword("p@$$w0rd🔐");
    expect(hash).toHaveLength(64);
  });

  it("produces known SHA-256 hash for 'abc'", async () => {
    // Verified via: echo -n "abc" | shasum -a 256
    const hash = await hashPassword("abc");
    expect(hash).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });
});

describe("verifyPassword", () => {
  it("returns true when password matches stored hash", async () => {
    const stored = await hashPassword("correct-horse");
    expect(await verifyPassword("correct-horse", stored)).toBe(true);
  });

  it("returns false when password does not match", async () => {
    const stored = await hashPassword("correct-horse");
    expect(await verifyPassword("wrong-password", stored)).toBe(false);
  });

  it("returns false for empty password against non-empty hash", async () => {
    const stored = await hashPassword("secret");
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("is case-sensitive", async () => {
    const stored = await hashPassword("Secret");
    expect(await verifyPassword("secret", stored)).toBe(false);
    expect(await verifyPassword("SECRET", stored)).toBe(false);
    expect(await verifyPassword("Secret", stored)).toBe(true);
  });
});
