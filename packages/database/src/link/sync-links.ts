/**
 * @cms/database - Sync Links
 */

import { prisma } from "../index";
import type { Link } from "@prisma/client";

export interface SyncLinksInput {
  links: Array<{ domain: string; key: string }>;
  userId: string;
  workspaceId: string;
}

export interface SyncLinksResult {
  syncedCount: number;
  syncedLinks: Array<{ id: string; domain: string; key: string; url: string; shortLink: string }>;
  errors: Array<{ domain: string; key: string; error: string }>;
}

/**
 * Sync publicly created links (userId=null) to a user's workspace
 * This allows users to claim links they created before signing up
 */
export async function syncLinks(data: SyncLinksInput): Promise<SyncLinksResult> {
  const { links, userId, workspaceId } = data;

  const result: SyncLinksResult = {
    syncedCount: 0,
    syncedLinks: [],
    errors: [],
  };

  // Find unclaimed links (userId is null) that match the provided domain/key pairs
  const unclaimedLinks = await Promise.all(
    links.map(async link => {
      return await prisma.link.findUnique({
        where: {
          domain_key: {
            domain: link.domain,
            key: link.key,
          },
        },
      });
    })
  );

  // Filter to only links that are unclaimed (userId is null)
  const linksToSync = unclaimedLinks.filter((link): link is Link => link !== null && link.userId === null);

  if (linksToSync.length === 0) {
    return result;
  }

  // Update links in a transaction
  try {
    const updatedLinks = await prisma.$transaction(async tx => {
      // Update all unclaimed links to belong to the user and workspace
      const updateResult = await tx.link.updateMany({
        where: {
          id: {
            in: linksToSync.map(link => link.id),
          },
        },
        data: {
          userId,
          workspaceId,
          publicStats: false, // Make links private when synced
        },
      });

      // Fetch the updated links
      const synced = await tx.link.findMany({
        where: {
          id: {
            in: linksToSync.map(link => link.id),
          },
        },
      });

      // Remove shared dashboards (if any)
      await tx.dashboard.deleteMany({
        where: {
          linkId: {
            in: linksToSync.map(link => link.id),
          },
        },
      });

      return synced;
    });

    result.syncedCount = updatedLinks.length;
    result.syncedLinks = updatedLinks.map(link => ({
      id: link.id,
      domain: link.domain,
      key: link.key,
      url: link.url,
      shortLink: link.shortLink,
    }));
  } catch (error) {
    // If transaction fails, add errors for all links
    linksToSync.forEach(link => {
      result.errors.push({
        domain: link.domain,
        key: link.key,
        error: error instanceof Error ? error.message : "Failed to sync link",
      });
    });
  }

  return result;
}
