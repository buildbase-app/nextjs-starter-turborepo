/**
 * @cms/database - Update Link
 */

import { prisma } from "../index";
import type { Link } from "@prisma/client";
import type { UpdateLinkInput } from "./types";
import { KEY_PATTERN, MAX_KEY_LENGTH, MAX_TAGS_PER_LINK } from "./constants";
import { hashPassword } from "@cms/shortlink";

/**
 * Update an existing link
 */
export async function updateLink(id: string, workspaceId: string, data: UpdateLinkInput): Promise<Link> {
  // Verify link exists and belongs to workspace
  const existingLink = await prisma.link.findFirst({
    where: { id, workspaceId },
  });

  if (!existingLink) {
    throw new Error("Link not found");
  }

  const updateData: Record<string, unknown> = {};

  // Validate and update key if provided
  if (data.key !== undefined) {
    const key = data.key.trim();
    if (key.length > MAX_KEY_LENGTH) {
      throw new Error(`Key must be at most ${MAX_KEY_LENGTH} characters`);
    }
    if (!KEY_PATTERN.test(key)) {
      throw new Error("Key must contain only alphanumeric characters, hyphens, and underscores");
    }

    // Check uniqueness for domain+key (excluding current link)
    if (key !== existingLink.key) {
      const conflict = await prisma.link.findUnique({
        where: { domain_key: { domain: existingLink.domain, key } },
      });
      if (conflict && conflict.id !== id) {
        throw new Error(`A link with key "${key}" already exists for domain "${existingLink.domain}"`);
      }
      updateData.key = key;
      updateData.shortLink = `https://${existingLink.domain}/${key}`;
    }
  }

  if (data.url !== undefined) updateData.url = data.url;
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.image !== undefined) updateData.image = data.image;
  if (data.utmSource !== undefined) updateData.utmSource = data.utmSource;
  if (data.utmMedium !== undefined) updateData.utmMedium = data.utmMedium;
  if (data.utmCampaign !== undefined) updateData.utmCampaign = data.utmCampaign;
  if (data.utmTerm !== undefined) updateData.utmTerm = data.utmTerm;
  if (data.utmContent !== undefined) updateData.utmContent = data.utmContent;
  if (data.expiresAt !== undefined) updateData.expiresAt = data.expiresAt;
  if (data.expiredUrl !== undefined) updateData.expiredUrl = data.expiredUrl;
  if (data.password !== undefined) {
    updateData.password = data.password !== null ? await hashPassword(data.password) : null;
  }
  if (data.proxy !== undefined) updateData.proxy = data.proxy;
  if (data.publicStats !== undefined) updateData.publicStats = data.publicStats;
  if (data.testVariants !== undefined) {
    updateData.testVariants = data.testVariants;
    if (data.testVariants && !existingLink.testStartedAt) {
      updateData.testStartedAt = new Date();
    }
    if (data.testVariants === null) {
      updateData.testVariants = null;
      updateData.testStartedAt = null;
      updateData.testCompletedAt = null;
    }
  }
  if (data.testStartedAt !== undefined) updateData.testStartedAt = data.testStartedAt;
  if (data.testCompletedAt !== undefined) updateData.testCompletedAt = data.testCompletedAt;
  if (data.rewrite !== undefined) updateData.rewrite = data.rewrite;
  if (data.doIndex !== undefined) updateData.doIndex = data.doIndex;
  if (data.video !== undefined) updateData.video = data.video;
  if (data.disabledAt !== undefined) updateData.disabledAt = data.disabledAt;
  if (data.externalId !== undefined) updateData.externalId = data.externalId;
  if (data.tenantId !== undefined) updateData.tenantId = data.tenantId;
  if (data.ref !== undefined) updateData.ref = data.ref;
  if (data.linkRetentionCleanupDisabledAt !== undefined)
    updateData.linkRetentionCleanupDisabledAt = data.linkRetentionCleanupDisabledAt;
  if (data.trackConversion !== undefined) updateData.trackConversion = data.trackConversion;
  if (data.ios !== undefined) updateData.ios = data.ios;
  if (data.android !== undefined) updateData.android = data.android;
  if (data.geo !== undefined) updateData.geo = data.geo;
  if (data.archived !== undefined) updateData.archived = data.archived;

  // Validate folder if provided
  if (data.folderId !== undefined) {
    if (data.folderId !== null) {
      const folder = await prisma.linkFolder.findFirst({
        where: { id: data.folderId, workspaceId },
      });
      if (!folder) {
        throw new Error("Folder not found");
      }
    }
    updateData.folderId = data.folderId;
  }

  // Handle tag updates in a transaction
  if (data.tagIds !== undefined) {
    if (data.tagIds.length > MAX_TAGS_PER_LINK) {
      throw new Error(`Maximum ${MAX_TAGS_PER_LINK} tags per link allowed`);
    }

    const uniqueTagIds = [...new Set(data.tagIds)];

    // Validate all tags exist and belong to workspace
    if (uniqueTagIds.length > 0) {
      const tags = await prisma.linkTag.findMany({
        where: { id: { in: uniqueTagIds }, workspaceId },
      });
      if (tags.length !== uniqueTagIds.length) {
        throw new Error("One or more tags not found or not in the same workspace");
      }
    }

    // Update link and tags in a transaction
    return prisma.$transaction(async tx => {
      // Delete existing tag assignments
      await tx.linkTagAssignment.deleteMany({
        where: { linkId: id },
      });

      // Create new tag assignments
      if (uniqueTagIds.length > 0) {
        await Promise.all(
          uniqueTagIds.map(tagId =>
            tx.linkTagAssignment.create({
              data: { linkId: id, tagId },
            })
          )
        );
      }

      // Update link fields
      return tx.link.update({
        where: { id },
        data: updateData,
      });
    });
  }

  // Update link fields only (no tag changes)
  return prisma.link.update({
    where: { id },
    data: updateData,
  });
}
