/**
 * @cms/database - Update Domain
 */

import { prisma } from "../index";
import type { Domain } from "@prisma/client";
import type { UpdateDomainInput } from "./types";

/**
 * Update an existing domain
 */
export async function updateDomain(id: string, workspaceId: string, data: UpdateDomainInput): Promise<Domain> {
  // Verify domain exists and belongs to workspace
  const existingDomain = await prisma.domain.findFirst({
    where: { id, workspaceId },
  });

  if (!existingDomain) {
    throw new Error("Domain not found");
  }

  // If setting as primary, unset primary on all other domains in the workspace
  if (data.primary === true) {
    await prisma.domain.updateMany({
      where: { workspaceId, primary: true, NOT: { id } },
      data: { primary: false },
    });
  }

  const updateData: Record<string, unknown> = {};

  if (data.primary !== undefined) {
    updateData.primary = data.primary;
  }

  if (data.placeholder !== undefined) {
    updateData.placeholder = data.placeholder;
  }

  if (data.expiredUrl !== undefined) {
    updateData.expiredUrl = data.expiredUrl;
  }

  if (data.notFoundUrl !== undefined) {
    updateData.notFoundUrl = data.notFoundUrl;
  }

  if (data.archived !== undefined) {
    updateData.archived = data.archived;
  }

  if (data.logo !== undefined) updateData.logo = data.logo;
  if (data.linkRetentionDays !== undefined) updateData.linkRetentionDays = data.linkRetentionDays;
  if (data.appleAppSiteAssociation !== undefined) updateData.appleAppSiteAssociation = data.appleAppSiteAssociation;
  if (data.assetLinks !== undefined) updateData.assetLinks = data.assetLinks;

  return prisma.domain.update({
    where: { id },
    data: updateData,
  });
}
