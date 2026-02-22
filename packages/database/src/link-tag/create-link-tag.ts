/**
 * @cms/database - Create Link Tag
 */

import { prisma } from "../index";
import type { LinkTag } from "@prisma/client";
import type { CreateLinkTagInput } from "./types";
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
 * Create a new link tag
 */
export async function createLinkTag(data: CreateLinkTagInput): Promise<LinkTag> {
  // Validate tag name format
  validateTagName(data.name);

  // Generate slug
  const baseSlug = generateSlug(data.name.trim());
  let slug = baseSlug;
  let counter = 1;

  // Ensure unique slug within workspace (@@unique([workspaceId, slug]))
  while (true) {
    const existing = await prisma.linkTag.findFirst({
      where: { workspaceId: data.workspaceId, slug },
    });
    if (!existing) break;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return prisma.linkTag.create({
    data: {
      name: data.name.trim(),
      slug,
      color: data.color || null,
      workspaceId: data.workspaceId,
      userId: data.userId,
    },
  });
}
