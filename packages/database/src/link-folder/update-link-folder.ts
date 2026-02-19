/**
 * @cms/database - Update Link Folder
 */

import { prisma } from "../index";
import type { LinkFolder } from "@prisma/client";
import type { UpdateLinkFolderInput } from "./types";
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
 * Update an existing link folder
 */
export async function updateLinkFolder(
  id: string,
  workspaceId: string,
  data: UpdateLinkFolderInput
): Promise<LinkFolder> {
  // Verify folder exists and belongs to workspace
  const existingFolder = await prisma.linkFolder.findFirst({
    where: { id, workspaceId },
  });

  if (!existingFolder) {
    throw new Error("Link folder not found");
  }

  // Validate folder name if provided
  if (data.name !== undefined) {
    validateFolderName(data.name);
  }

  const updateData: Record<string, unknown> = {};

  // Check name uniqueness if name is being changed
  if (data.name !== undefined && data.name.trim() !== existingFolder.name) {
    const trimmedName = data.name.trim();
    const conflict = await prisma.linkFolder.findFirst({
      where: { workspaceId, name: trimmedName, NOT: { id } },
    });
    if (conflict) {
      throw new Error(`A folder with name "${trimmedName}" already exists in this workspace`);
    }
    updateData.name = trimmedName;
  }

  if (data.description !== undefined) {
    updateData.description = data.description;
  }

  if (data.type !== undefined) {
    updateData.type = data.type;
  }

  return prisma.linkFolder.update({
    where: { id },
    data: updateData,
  });
}
