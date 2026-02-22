/**
 * @cms/database - Get Link Tag
 */

import { prisma } from "../index";
import type { LinkTagWithDetails } from "./types";

/**
 * Find link tag by ID with usage count
 */
export async function getLinkTagById(id: string, workspaceId: string): Promise<LinkTagWithDetails | null> {
  const tag = await prisma.linkTag.findFirst({
    where: { id, workspaceId },
    include: {
      _count: {
        select: { linkTagAssignments: true },
      },
    },
  });

  if (!tag) {
    return null;
  }

  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    color: tag.color,
    count: tag._count.linkTagAssignments,
    createdAt: tag.createdAt.toISOString(),
    updatedAt: tag.updatedAt.toISOString(),
  };
}
