/**
 * @cms/database - Create Link Folder
 */

import { prisma } from "../index";
import type { LinkFolder } from "@prisma/client";
import type { CreateLinkFolderInput } from "./types";
import { MIN_FOLDER_NAME_LENGTH, MAX_FOLDER_NAME_LENGTH } from "./constants";

/**
 * Validate folder name format
 */
function validateFolderName(name: string): void {
  const trimmed = name.trim();
  if (trimmed.length < MIN_FOLDER_NAME_LENGTH) {
    throw new Error(`Folder name must be at least ${MIN_FOLDER_NAME_LENGTH} character(s)`);
  }
  if (trimmed.length > MAX_FOLDER_NAME_LENGTH) {
    throw new Error(`Folder name must be at most ${MAX_FOLDER_NAME_LENGTH} characters`);
  }
}

/**
 * Create a new link folder
 */
export async function createLinkFolder(data: CreateLinkFolderInput): Promise<LinkFolder> {
  // Validate folder name format
  validateFolderName(data.name);

  const trimmedName = data.name.trim();

  // Check name uniqueness within workspace (@@unique([workspaceId, name]))
  const existing = await prisma.linkFolder.findFirst({
    where: { workspaceId: data.workspaceId, name: trimmedName },
  });

  if (existing) {
    throw new Error(`A folder with name "${trimmedName}" already exists in this workspace`);
  }

  return prisma.linkFolder.create({
    data: {
      name: trimmedName,
      description: data.description || null,
      type: data.type || "default",
      workspaceId: data.workspaceId,
      userId: data.userId,
    },
  });
}
