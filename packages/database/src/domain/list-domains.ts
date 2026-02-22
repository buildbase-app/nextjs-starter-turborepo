/**
 * @cms/database - List Domains
 */

import { prisma } from "../index";
import type { DomainWithDetails } from "./types";

/**
 * List domains for a workspace, ordered primary first then by createdAt ascending.
 * Optionally filter by archived status.
 */
export async function listDomains(options: { workspaceId: string; archived?: boolean }): Promise<DomainWithDetails[]> {
  const { workspaceId, archived } = options;

  const where: Record<string, unknown> = { workspaceId };

  if (archived !== undefined) {
    where.archived = archived;
  }

  const domains = await prisma.domain.findMany({
    where,
    orderBy: [{ primary: "desc" }, { createdAt: "asc" }],
  });

  return domains.map(domain => ({
    id: domain.id,
    slug: domain.slug,
    verified: domain.verified,
    primary: domain.primary,
    placeholder: domain.placeholder,
    expiredUrl: domain.expiredUrl,
    notFoundUrl: domain.notFoundUrl,
    caseSensitive: domain.caseSensitive ?? false,
    logo: domain.logo ?? null,
    linkRetentionDays: domain.linkRetentionDays ?? null,
    appleAppSiteAssociation: (domain.appleAppSiteAssociation as Record<string, unknown> | null) ?? null,
    assetLinks: (domain.assetLinks as Record<string, unknown>[] | null) ?? null,
    archived: domain.archived,
    lastChecked: domain.lastChecked ? domain.lastChecked.toISOString() : null,
    createdAt: domain.createdAt.toISOString(),
    updatedAt: domain.updatedAt.toISOString(),
  }));
}
