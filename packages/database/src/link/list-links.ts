/**
 * @cms/database - List Links
 */

import { prisma } from "../index";
import type { ListLinksOptions, PaginatedLinks } from "./types";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "./constants";

/**
 * List links with pagination and filters
 */
export async function listLinks(options: ListLinksOptions): Promise<PaginatedLinks> {
  const {
    workspaceId,
    folderId,
    tagIds,
    search,
    archived,
    domain,
    sortBy = "createdAt",
    sortOrder = "desc",
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
  } = options;

  const finalLimit = Math.min(limit, MAX_PAGE_SIZE);
  const skip = (page - 1) * finalLimit;

  // Build where clause
  const where: Record<string, unknown> = { workspaceId };

  if (folderId !== undefined) {
    where.folderId = folderId === null ? null : folderId;
  }

  if (tagIds && tagIds.length > 0) {
    where.linkTagAssignments = {
      some: {
        tagId: { in: tagIds },
      },
    };
  }

  if (search) {
    where.OR = [
      { url: { contains: search, mode: "insensitive" } },
      { shortLink: { contains: search, mode: "insensitive" } },
      { title: { contains: search, mode: "insensitive" } },
      { key: { contains: search, mode: "insensitive" } },
    ];
  }

  if (archived !== undefined) {
    where.archived = archived;
  }

  if (domain) {
    where.domain = domain;
  }

  if (options.userId) {
    where.userId = options.userId;
  }

  if (options.tenantId) {
    where.tenantId = options.tenantId;
  }

  if (options.externalIds && options.externalIds.length > 0) {
    where.externalId = { in: options.externalIds };
  }

  // Build orderBy clause
  const orderBy: Record<string, "asc" | "desc"> = {};
  switch (sortBy) {
    case "clicks":
      orderBy.clicks = sortOrder;
      break;
    case "lastClicked":
      orderBy.lastClicked = sortOrder;
      break;
    case "updatedAt":
      orderBy.updatedAt = sortOrder;
      break;
    case "createdAt":
    default:
      orderBy.createdAt = sortOrder;
      break;
  }

  // Query links with pagination
  const [links, totalDocs] = await Promise.all([
    prisma.link.findMany({
      where,
      include: {
        folder: {
          select: { id: true, name: true },
        },
        linkTagAssignments: {
          include: {
            tag: {
              select: { id: true, name: true, slug: true, color: true },
            },
          },
        },
      },
      orderBy,
      skip,
      take: finalLimit,
    }),
    prisma.link.count({ where }),
  ]);

  // Transform response
  const docs = links.map(link => ({
    id: link.id,
    domain: link.domain,
    key: link.key,
    url: link.url,
    shortLink: link.shortLink,
    title: link.title,
    description: link.description,
    image: link.image,
    utmSource: link.utmSource,
    utmMedium: link.utmMedium,
    utmCampaign: link.utmCampaign,
    utmTerm: link.utmTerm,
    utmContent: link.utmContent,
    archived: link.archived,
    expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
    expiredUrl: link.expiredUrl ?? null,
    password: link.password ?? null,
    proxy: link.proxy ?? false,
    publicStats: link.publicStats ?? false,
    rewrite: link.rewrite,
    doIndex: link.doIndex,
    video: link.video ?? null,
    disabledAt: link.disabledAt?.toISOString() ?? null,
    externalId: link.externalId ?? null,
    tenantId: link.tenantId ?? null,
    ref: link.ref ?? null,
    linkRetentionCleanupDisabledAt: link.linkRetentionCleanupDisabledAt?.toISOString() ?? null,
    ios: link.ios ?? null,
    android: link.android ?? null,
    geo: (link.geo as Record<string, string>) ?? null,
    testVariants: (link.testVariants as Array<{ url: string; percentage: number }>) ?? null,
    testStartedAt: link.testStartedAt ? link.testStartedAt.toISOString() : null,
    testCompletedAt: link.testCompletedAt ? link.testCompletedAt.toISOString() : null,
    folderId: link.folderId ?? null,
    clicks: link.clicks,
    lastClicked: link.lastClicked ? link.lastClicked.toISOString() : null,
    leads: link.leads ?? 0,
    conversions: link.conversions ?? 0,
    sales: link.sales ?? 0,
    saleAmount: link.saleAmount ?? 0,
    lastLeadAt: link.lastLeadAt ? link.lastLeadAt.toISOString() : null,
    lastConversionAt: link.lastConversionAt ? link.lastConversionAt.toISOString() : null,
    trackConversion: link.trackConversion ?? false,
    folder: link.folder,
    tags: link.linkTagAssignments
      .map((lta: { tag: { id: string; name: string; slug: string; color: string | null } | null }) => lta.tag)
      .filter(
        (
          tag: { id: string; name: string; slug: string; color: string | null } | null
        ): tag is { id: string; name: string; slug: string; color: string | null } => tag !== null
      ),
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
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

/**
 * List links for CSV export (no pagination, up to 10k)
 */
export async function listLinksForExport(options: {
  workspaceId: string;
  folderId?: string;
  tagIds?: string[];
  search?: string;
  archived?: boolean;
  domain?: string;
}): Promise<Array<Record<string, unknown>>> {
  const where: Record<string, unknown> = {
    workspaceId: options.workspaceId,
  };

  if (options.folderId !== undefined) {
    where.folderId = options.folderId;
  }
  if (options.archived !== undefined) {
    where.archived = options.archived;
  }
  if (options.domain) {
    where.domain = options.domain;
  }
  if (options.search) {
    where.OR = [
      { url: { contains: options.search, mode: "insensitive" } },
      { key: { contains: options.search, mode: "insensitive" } },
      { title: { contains: options.search, mode: "insensitive" } },
    ];
  }

  const links = await prisma.link.findMany({
    where,
    select: {
      domain: true,
      key: true,
      shortLink: true,
      url: true,
      title: true,
      description: true,
      utmSource: true,
      utmMedium: true,
      utmCampaign: true,
      utmTerm: true,
      utmContent: true,
      archived: true,
      expiresAt: true,
      proxy: true,
      publicStats: true,
      rewrite: true,
      doIndex: true,
      clicks: true,
      lastClicked: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 10000,
  });

  return links.map(link => ({
    domain: link.domain,
    key: link.key,
    shortLink: link.shortLink,
    url: link.url,
    title: link.title ?? "",
    description: link.description ?? "",
    utmSource: link.utmSource ?? "",
    utmMedium: link.utmMedium ?? "",
    utmCampaign: link.utmCampaign ?? "",
    utmTerm: link.utmTerm ?? "",
    utmContent: link.utmContent ?? "",
    archived: link.archived,
    expiresAt: link.expiresAt instanceof Date ? link.expiresAt.toISOString() : (link.expiresAt ?? ""),
    proxy: link.proxy,
    publicStats: link.publicStats,
    rewrite: link.rewrite,
    doIndex: link.doIndex,
    clicks: link.clicks,
    lastClicked: link.lastClicked instanceof Date ? link.lastClicked.toISOString() : (link.lastClicked ?? ""),
    createdAt: link.createdAt instanceof Date ? link.createdAt.toISOString() : link.createdAt,
    updatedAt: link.updatedAt instanceof Date ? link.updatedAt.toISOString() : link.updatedAt,
  }));
}
