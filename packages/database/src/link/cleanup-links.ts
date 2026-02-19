/**
 * @cms/database - Link Retention Cleanup
 */

import { prisma } from "../index";

/**
 * Get links that should be cleaned up based on domain retention policy
 */
export async function getLinksForRetentionCleanup(
  domainSlug: string,
  retentionDays: number,
  limit: number = 100
): Promise<Array<{ id: string; domain: string; key: string }>> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

  const links = await prisma.link.findMany({
    where: {
      domain: domainSlug,
      createdAt: { lt: cutoffDate },
      linkRetentionCleanupDisabledAt: null,
      archived: false,
    },
    select: {
      id: true,
      domain: true,
      key: true,
    },
    take: limit,
    orderBy: { createdAt: "asc" },
  });

  return links;
}

/**
 * Bulk delete links by IDs
 */
export async function bulkDeleteLinks(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;

  // Delete tag assignments first
  await prisma.linkTagAssignment.deleteMany({
    where: { linkId: { in: ids } },
  });

  // Delete click events
  await prisma.clickEvent.deleteMany({
    where: { linkId: { in: ids } },
  });

  // Delete links
  const result = await prisma.link.deleteMany({
    where: { id: { in: ids } },
  });

  return result.count;
}
