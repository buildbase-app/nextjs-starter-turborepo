/**
 * @cms/database - List Link Folders
 */

import { prisma } from "../index";
import type { ListLinkFoldersOptions, PaginatedLinkFolders } from "./types";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "./constants";

/**
 * List link folders with pagination and filters
 */
export async function listLinkFolders(options: ListLinkFoldersOptions): Promise<PaginatedLinkFolders> {
  const { workspaceId, search, page = 1, limit = DEFAULT_PAGE_SIZE } = options;

  const finalLimit = Math.min(limit, MAX_PAGE_SIZE);
  const skip = (page - 1) * finalLimit;

  // Build where clause
  const where: Record<string, unknown> = { workspaceId };

  if (search) {
    where.name = {
      contains: search,
      mode: "insensitive",
    };
  }

  // Query folders with link count
  const [folders, totalDocs] = await Promise.all([
    prisma.linkFolder.findMany({
      where,
      include: {
        _count: {
          select: { links: true },
        },
      },
      orderBy: { name: "asc" },
      skip,
      take: finalLimit,
    }),
    prisma.linkFolder.count({ where }),
  ]);

  const docs = folders.map(folder => ({
    id: folder.id,
    name: folder.name,
    description: folder.description,
    type: folder.type ?? "default",
    _count: folder._count,
    createdAt: folder.createdAt.toISOString(),
    updatedAt: folder.updatedAt.toISOString(),
  }));

  const totalPages = Math.ceil(totalDocs / finalLimit);

  return {
    docs,
    totalDocs,
    limit: finalLimit,
    page,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
