/**
 * @cms/database - Update Link Tag
 */

import { prisma } from "../index";
import type { LinkTag } from "@prisma/client";
import type { UpdateLinkTagInput } from "./types";
import { MIN_TAG_NAME_LENGTH, MAX_TAG_NAME_LENGTH, TAG_NAME_PATTERN } from "./constants";

/**
 * Validate tag name format
 */
function validateTagName(name: string): void {
  const trimmed = name.trim();
  if (trimmed.length < MIN_TAG_NAME_LENGTH) {
    throw new Error(`Tag name must be at least ${MIN_TAG_NAME_LENGTH} character(s)`);
  }
  if (trimmed.length > MAX_TAG_NAME_LENGTH) {
    throw new Error(`Tag name must be at most ${MAX_TAG_NAME_LENGTH} characters`);
  }
  if (!TAG_NAME_PATTERN.test(trimmed)) {
    throw new Error("Tag name must contain only alphanumeric characters, spaces, hyphens, and underscores");
  }
}

/**
 * Generate slug from name
 */
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Update an existing link tag
 */
export async function updateLinkTag(id: string, workspaceId: string, data: UpdateLinkTagInput): Promise<LinkTag> {
  // Verify tag exists and belongs to workspace
  const existingTag = await prisma.linkTag.findFirst({
    where: { id, workspaceId },
  });

  if (!existingTag) {
    throw new Error("Link tag not found");
  }

  // Validate tag name if provided
  if (data.name !== undefined) {
    validateTagName(data.name);
  }

  const updateData: Record<string, unknown> = {};

  if (data.name !== undefined && data.name.trim() !== existingTag.name) {
    updateData.name = data.name.trim();

    // Update slug if name changed
    const baseSlug = generateSlug(data.name.trim());
    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await prisma.linkTag.findFirst({
        where: { workspaceId, slug, NOT: { id } },
      });
      if (!existing) break;
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    updateData.slug = slug;
  }

  if (data.color !== undefined) {
    updateData.color = data.color;
  }

  return prisma.linkTag.update({
    where: { id },
    data: updateData,
  });
}
