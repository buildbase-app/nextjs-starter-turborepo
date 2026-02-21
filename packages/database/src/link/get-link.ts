/**
 * @cms/database - Get Link
 */

import { prisma } from "../prisma";
import type { LinkWithDetails } from "./types";

/**
 * Transform a raw link record into LinkWithDetails
 */
function transformLink(link: any): LinkWithDetails {
  return {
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
  };
}

/**
 * Common include clause for link queries
 */
const linkInclude = {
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
};

/**
 * Find link by ID with workspace check
 */
export async function getLinkById(id: string, workspaceId: string): Promise<LinkWithDetails | null> {
  const link = await prisma.link.findFirst({
    where: { id, workspaceId },
    include: linkInclude,
  });

  if (!link) {
    return null;
  }

  return transformLink(link);
}

/**
 * Find link by ID for public stats (no workspace check, requires publicStats=true)
 */
export async function getLinkByIdPublic(id: string): Promise<(LinkWithDetails & { workspaceId: string }) | null> {
  const link = await prisma.link.findFirst({
    where: { id, publicStats: true },
    include: linkInclude,
  });

  if (!link) {
    return null;
  }

  return { ...transformLink(link), workspaceId: link.workspaceId };
}

/**
 * Find link by domain + key (for redirect resolution)
 */
export async function getLinkByDomainKey(domain: string, key: string): Promise<LinkWithDetails | null> {
  const link = await prisma.link.findUnique({
    where: { domain_key: { domain, key } },
    include: linkInclude,
  });

  if (!link) {
    return null;
  }

  return transformLink(link);
}

/**
 * Get a link by externalId (and optionally tenantId)
 */
export async function getLinkByExternalId(
  externalId: string,
  workspaceId: string,
  tenantId?: string
): Promise<LinkWithDetails | null> {
  const where: Record<string, unknown> = { externalId, workspaceId };
  if (tenantId) where.tenantId = tenantId;

  const link = await prisma.link.findFirst({
    where,
    include: linkInclude,
  });

  if (!link) return null;
  return transformLink(link);
}
