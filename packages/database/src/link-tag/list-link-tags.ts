/**
 * @cms/database - List Link Tags
 */

import { prisma } from "../index";
import type { ListLinkTagsOptions, PaginatedLinkTags } from "./types";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "./constants";

/**
 * List link tags with pagination and filters
 */
export async function listLinkTags(options: ListLinkTagsOptions): Promise<PaginatedLinkTags> {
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

  // Query tags with usage count
  const [tags, totalDocs] = await Promise.all([
    prisma.linkTag.findMany({
      where,
      include: {
        _count: {
          select: { linkTagAssignments: true },
        },
      },
      orderBy: { name: "asc" },
      skip,
      take: finalLimit,
    }),
    prisma.linkTag.count({ where }),
  ]);

  const docs = tags.map((tag) => ({
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    color: tag.color,
    count: tag._count.linkTagAssignments,
    createdAt: tag.createdAt.toISOString(),
    updatedAt: tag.updatedAt.toISOString(),
  }));

  const totalPages = Math.ceil(totalDocs / finalLimit);

  return {
    docs,
    total: totalDocs,
    totalDocs,
    limit: finalLimit,
    page,
    totalPages,
  };
}
