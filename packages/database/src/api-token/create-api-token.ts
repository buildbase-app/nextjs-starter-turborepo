/**
 * @cms/database - Create ApiToken
 */

import { createHash, randomBytes } from "crypto";
import { prisma } from "../index";
import type { CreateApiTokenInput, ApiTokenCreateResult } from "./types";

/**
 * Generate a raw API token and return it along with its hash and display prefix.
 * Token format: `mt_<32 random bytes as hex>` (74 chars total)
 */
function generateRawToken(): { rawToken: string; tokenHash: string; prefix: string } {
  const rawToken = `mt_${randomBytes(32).toString("hex")}`;
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const prefix = rawToken.slice(0, 10); // "mt_" + first 7 chars of hex
  return { rawToken, tokenHash, prefix };
}

/**
 * Create a new API token for a workspace.
 * Returns the raw token ONCE — it is never stored in plain text.
 */
export async function createApiToken(data: CreateApiTokenInput): Promise<ApiTokenCreateResult> {
  const { rawToken, tokenHash, prefix } = generateRawToken();

  const token = await prisma.apiToken.create({
    data: {
      workspaceId: data.workspaceId,
      name: data.name,
      tokenHash,
      prefix,
      scopes: data.scopes,
      expiresAt: data.expiresAt ?? null,
      createdBy: data.createdBy,
    },
  });

  return {
    id: token.id,
    name: token.name,
    prefix: token.prefix,
    scopes: token.scopes,
    lastUsedAt: token.lastUsedAt,
    expiresAt: token.expiresAt,
    createdBy: token.createdBy,
    createdAt: token.createdAt,
    updatedAt: token.updatedAt,
    rawToken,
  };
}

/**
 * Look up a workspace by raw token (hashes it first).
 * Also updates lastUsedAt on hit.
 * Returns workspaceId, scopes, and createdBy userId for use in downstream operations.
 */
export async function getWorkspaceByApiToken(rawToken: string): Promise<{
  workspaceId: string;
  scopes: string[];
  createdBy: string;
} | null> {
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  const token = await prisma.apiToken.findUnique({
    where: { tokenHash },
    select: { workspaceId: true, scopes: true, expiresAt: true, id: true, createdBy: true },
  });

  if (!token) return null;

  // Check expiry
  if (token.expiresAt && token.expiresAt < new Date()) {
    return null;
  }

  // Async update lastUsedAt (fire-and-forget, don't block the request)
  prisma.apiToken.update({ where: { id: token.id }, data: { lastUsedAt: new Date() } }).catch(() => {});

  return { workspaceId: token.workspaceId, scopes: token.scopes, createdBy: token.createdBy };
}
