/**
 * @cms/database - Delete Link Folder
 */

import { prisma } from "../index";

/**
 * Delete a link folder by ID
 * Links in the folder will have their folderId set to null (onDelete: SetNull in schema)
 */
export async function deleteLinkFolder(id: string, workspaceId: string): Promise<void> {
  // Verify folder exists and belongs to workspace
  const folder = await prisma.linkFolder.findFirst({
    where: { id, workspaceId },
  });

  if (!folder) {
    throw new Error("Link folder not found");
  }

  // Delete folder (links will have folderId set to null via onDelete: SetNull)
  await prisma.linkFolder.delete({ where: { id } });
}
