/**
 * @cms/database - List ApiTokens
 */

import { prisma } from "../index";
import type { ApiTokenPublic } from "./types";

/**
 * List all API tokens for a workspace (never exposes tokenHash)
 */
export async function listApiTokens(workspaceId: string): Promise<ApiTokenPublic[]> {
  const tokens = await prisma.apiToken.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      scopes: true,
      lastUsedAt: true,
      expiresAt: true,
      createdBy: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return tokens;
}
