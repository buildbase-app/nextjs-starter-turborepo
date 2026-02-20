/**
 * @cms/database - Get Domain
 */

import { prisma } from "../prisma";
import type { DomainWithDetails } from "./types";
import { DEFAULT_DOMAIN } from "./constants";

/**
 * Serialize a domain record to DomainWithDetails (dates to ISO strings)
 */
function serializeDomain(domain: {
  id: string;
  slug: string;
  verified: boolean;
  primary: boolean;
  placeholder: string | null;
  expiredUrl: string | null;
  notFoundUrl: string | null;
  caseSensitive: boolean;
  logo: string | null;
  linkRetentionDays: number | null;
  appleAppSiteAssociation: unknown;
  assetLinks: unknown;
  archived: boolean;
  lastChecked: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): DomainWithDetails {
  return {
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
  };
}

/**
 * Find domain by ID with workspace ownership check
 */
export async function getDomainById(id: string, workspaceId: string): Promise<DomainWithDetails | null> {
  const domain = await prisma.domain.findFirst({
    where: { id, workspaceId },
  });

  if (!domain) {
    return null;
  }

  return serializeDomain(domain);
}

/**
 * Find domain by slug (no workspace filter, used by tracking app)
 */
export async function getDomainBySlug(slug: string): Promise<DomainWithDetails | null> {
  const domain = await prisma.domain.findUnique({
    where: { slug },
  });

  if (!domain) {
    return null;
  }

  return serializeDomain(domain);
}

/**
 * Check if a domain is valid for use within a workspace.
 * Returns true for the DEFAULT_DOMAIN.
 * For custom domains, verifies the domain belongs to the workspace,
 * is verified, and is not archived.
 */
export async function isDomainValidForWorkspace(slug: string, workspaceId: string): Promise<boolean> {
  // Default domain is always valid
  if (slug === DEFAULT_DOMAIN) {
    return true;
  }

  const domain = await prisma.domain.findFirst({
    where: {
      slug,
      workspaceId,
      verified: true,
      archived: false,
    },
  });

  return domain !== null;
}
