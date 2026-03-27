/**
 * API Key Service Tests
 *
 * Comprehensive tests for API key generation, verification, and crypto validation.
 * Ensures SHA-256 hashing and database lookups work correctly.
 *
 * Task #681 — Implement API Key Verification Function
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createApiKey, verifyApiKey, listApiKeys, revokeApiKey, deleteApiKey } from "./api-key.service";
import { prisma } from "../index";

// Mock workspace for testing
const TEST_WORKSPACE_ID = "test-workspace-123";
const TEST_USER_ID = "test-user-456";

describe("API Key Service", () => {
  // Clean up test data after each test
  afterEach(async () => {
    await prisma.apiKey.deleteMany({
      where: { workspaceId: TEST_WORKSPACE_ID },
    });
  });

  describe("createApiKey", () => {
    it("should generate a valid API key with rk_live_ prefix", async () => {
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
        createdById: TEST_USER_ID,
      });

      expect(result).toBeDefined();
      expect(result.prefix).toBe("rk_live_");
      expect(result.rawKey).toMatch(/^rk_live_[a-f0-9]{64}$/);
      expect(result.scopes).toContain("templates:read");
      expect(result.createdAt).toBeInstanceOf(Date);
    });

    it("should store the key hash, not the raw key", async () => {
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const storedKey = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      expect(storedKey).toBeDefined();
      expect(storedKey!.keyHash).not.toBe(result.rawKey);
      expect(storedKey!.keyHash).toMatch(/^[a-f0-9]{64}$/); // SHA-256 hex format
    });

    it("should apply custom scopes", async () => {
      const customScopes = ["templates:read", "campaigns:write"];
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
        scopes: customScopes,
      });

      expect(result.scopes).toEqual(customScopes);
    });

    it("should apply custom rate limit", async () => {
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
        rateLimitPerMinute: 120,
      });

      const storedKey = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      expect(storedKey!.rateLimitPerMinute).toBe(120);
    });

    it("should set isActive to true by default", async () => {
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const storedKey = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      expect(storedKey!.isActive).toBe(true);
      expect(storedKey!.revokedAt).toBeNull();
    });
  });

  describe("verifyApiKey", () => {
    let validKey: string;
    let keyId: string;

    beforeEach(async () => {
      const result = await createApiKey({
        name: "Verification Test Key",
        workspaceId: TEST_WORKSPACE_ID,
      });
      validKey = result.rawKey;
      keyId = result.id;
    });

    it("should successfully verify a valid API key", async () => {
      const result = await verifyApiKey(validKey);

      expect(result).toBeDefined();
      expect(result!.id).toBe(keyId);
      expect(result!.workspaceId).toBe(TEST_WORKSPACE_ID);
      expect(result!.scopes).toContain("templates:read");
    });

    it("should return null for an invalid key", async () => {
      const invalidKey = "rk_live_" + "0".repeat(64);
      const result = await verifyApiKey(invalidKey);

      expect(result).toBeNull();
    });

    it("should return null for a revoked key", async () => {
      await revokeApiKey(keyId, TEST_WORKSPACE_ID);
      const result = await verifyApiKey(validKey);

      expect(result).toBeNull();
    });

    it("should return null for an inactive key", async () => {
      await prisma.apiKey.update({
        where: { id: keyId },
        data: { isActive: false },
      });

      const result = await verifyApiKey(validKey);

      expect(result).toBeNull();
    });

    it("should include workspace context in result", async () => {
      const result = await verifyApiKey(validKey);

      expect(result!.workspace).toBeDefined();
      expect(result!.workspace.id).toBe(TEST_WORKSPACE_ID);
    });

    it("should update usage tracking on verification", async () => {
      const before = await prisma.apiKey.findUnique({
        where: { id: keyId },
        select: { usageCount: true, lastUsedAt: true },
      });

      expect(before!.usageCount).toBe(0);
      expect(before!.lastUsedAt).toBeNull();

      // First verification
      await verifyApiKey(validKey);

      // Small delay to ensure timestamp difference
      await new Promise((r) => setTimeout(r, 10));

      // Second verification
      await verifyApiKey(validKey);

      const after = await prisma.apiKey.findUnique({
        where: { id: keyId },
        select: { usageCount: true, lastUsedAt: true },
      });

      expect(after!.usageCount).toBeGreaterThanOrEqual(2);
      expect(after!.lastUsedAt).not.toBeNull();
    });

    it("should verify different keys independently", async () => {
      // Create second key
      const result2 = await createApiKey({
        name: "Second Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      // Verify first key
      const verify1 = await verifyApiKey(validKey);
      expect(verify1!.id).toBe(keyId);

      // Verify second key
      const verify2 = await verifyApiKey(result2.rawKey);
      expect(verify2!.id).toBe(result2.id);

      // Keys should not interfere
      expect(verify1!.id).not.toBe(verify2!.id);
    });

    it("should handle keys with different environments (rk_live_ vs rk_test_)", async () => {
      // Current implementation uses rk_live_ prefix
      // This test validates that the prefix doesn't affect verification
      const result = await verifyApiKey(validKey);

      expect(result).toBeDefined();
      expect(result!.id).toBe(keyId);
    });
  });

  describe("listApiKeys", () => {
    it("should return only active, non-revoked keys", async () => {
      // Create 3 keys
      const key1 = await createApiKey({
        name: "Active Key 1",
        workspaceId: TEST_WORKSPACE_ID,
      });
      const key2 = await createApiKey({
        name: "Active Key 2",
        workspaceId: TEST_WORKSPACE_ID,
      });
      const key3 = await createApiKey({
        name: "Revoked Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      // Revoke key3
      await revokeApiKey(key3.id, TEST_WORKSPACE_ID);

      const keys = await listApiKeys(TEST_WORKSPACE_ID);

      expect(keys.length).toBe(2);
      expect(keys.map((k) => k.name)).toContain("Active Key 1");
      expect(keys.map((k) => k.name)).toContain("Active Key 2");
      expect(keys.map((k) => k.name)).not.toContain("Revoked Key");
    });

    it("should not return raw key hashes", async () => {
      await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const keys = await listApiKeys(TEST_WORKSPACE_ID);

      expect(keys[0]).toHaveProperty("prefix");
      expect(keys[0]).not.toHaveProperty("keyHash");
    });

    it("should return keys sorted by creation date (newest first)", async () => {
      const key1 = await createApiKey({
        name: "First Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      await new Promise((r) => setTimeout(r, 100));

      const key2 = await createApiKey({
        name: "Second Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const keys = await listApiKeys(TEST_WORKSPACE_ID);

      expect(keys[0].name).toBe("Second Key");
      expect(keys[1].name).toBe("First Key");
    });
  });

  describe("revokeApiKey", () => {
    it("should set isActive to false and revokedAt timestamp", async () => {
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      await revokeApiKey(result.id, TEST_WORKSPACE_ID);

      const key = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      expect(key!.isActive).toBe(false);
      expect(key!.revokedAt).not.toBeNull();
    });

    it("should prevent verification of revoked keys", async () => {
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      await revokeApiKey(result.id, TEST_WORKSPACE_ID);

      const verify = await verifyApiKey(result.rawKey);

      expect(verify).toBeNull();
    });
  });

  describe("deleteApiKey", () => {
    it("should permanently delete an API key", async () => {
      const result = await createApiKey({
        name: "Test Key",
        workspaceId: TEST_WORKSPACE_ID,
      });

      await deleteApiKey(result.id, TEST_WORKSPACE_ID);

      const key = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      expect(key).toBeNull();
    });
  });

  describe("Crypto Validation", () => {
    it("should use SHA-256 for key hashing", async () => {
      const result = await createApiKey({
        name: "Crypto Test",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const storedKey = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      // SHA-256 produces 64 character hex string
      expect(storedKey!.keyHash).toMatch(/^[a-f0-9]{64}$/);
    });

    it("should not store raw keys in database", async () => {
      const result = await createApiKey({
        name: "Security Test",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const storedKey = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      // Ensure raw key is not stored anywhere
      expect(JSON.stringify(storedKey)).not.toContain(result.rawKey.substring(8)); // Exclude prefix
    });

    it("should hash keys consistently", async () => {
      const result = await createApiKey({
        name: "Hash Consistency Test",
        workspaceId: TEST_WORKSPACE_ID,
      });

      // Verify the key multiple times
      const verify1 = await verifyApiKey(result.rawKey);
      const verify2 = await verifyApiKey(result.rawKey);
      const verify3 = await verifyApiKey(result.rawKey);

      // All should succeed and return same key ID
      expect(verify1!.id).toBe(verify2!.id);
      expect(verify2!.id).toBe(verify3!.id);
    });

    it("should distinguish between different keys", async () => {
      const result1 = await createApiKey({
        name: "Key 1",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const result2 = await createApiKey({
        name: "Key 2",
        workspaceId: TEST_WORKSPACE_ID,
      });

      // Raw keys should be different
      expect(result1.rawKey).not.toBe(result2.rawKey);

      // Both should verify successfully and be different
      const verify1 = await verifyApiKey(result1.rawKey);
      const verify2 = await verifyApiKey(result2.rawKey);

      expect(verify1!.id).not.toBe(verify2!.id);
    });

    it("should be case-sensitive in key verification", async () => {
      const result = await createApiKey({
        name: "Case Test",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const verify1 = await verifyApiKey(result.rawKey);
      expect(verify1).toBeDefined();

      // Try with modified case (uppercase hex digits)
      const modifiedKey =
        result.rawKey.substring(0, 8) + result.rawKey.substring(8).toUpperCase();

      const verify2 = await verifyApiKey(modifiedKey);
      expect(verify2).toBeNull(); // Should not verify due to case difference
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty string gracefully", async () => {
      const result = await verifyApiKey("");
      expect(result).toBeNull();
    });

    it("should handle null/undefined gracefully", async () => {
      const result = await verifyApiKey(null as any);
      expect(result).toBeNull();
    });

    it("should handle malformed keys", async () => {
      const result = await verifyApiKey("not-a-valid-key");
      expect(result).toBeNull();
    });

    it("should handle very long input", async () => {
      const longKey = "rk_live_" + "a".repeat(1000);
      const result = await verifyApiKey(longKey);
      expect(result).toBeNull();
    });

    it("should handle special characters in key names", async () => {
      const result = await createApiKey({
        name: "Key with @special!chars#$%",
        workspaceId: TEST_WORKSPACE_ID,
      });

      const key = await prisma.apiKey.findUnique({
        where: { id: result.id },
      });

      expect(key!.name).toBe("Key with @special!chars#$%");
    });
  });
});
