/**
 * @cms/database - Get Link Folder
 */

import { prisma } from "../index";
import type { LinkFolderWithDetails } from "./types";

/**
 * Find link folder by ID with workspace check
 */
export async function getLinkFolderById(id: string, workspaceId: string): Promise<LinkFolderWithDetails | null> {
  const folder = await prisma.linkFolder.findFirst({
    where: { id, workspaceId },
    include: {
      _count: {
        select: { links: true },
      },
    },
  });

  if (!folder) {
    return null;
  }

  return {
    id: folder.id,
    name: folder.name,
    description: folder.description,
    type: folder.type ?? "default",
    _count: folder._count,
    createdAt: folder.createdAt.toISOString(),
    updatedAt: folder.updatedAt.toISOString(),
  };
}
