/**
 * @cms/database - Delete Link Tag
 */

import { prisma } from "../index";

/**
 * Delete a link tag by ID
 */
export async function deleteLinkTag(id: string, workspaceId: string): Promise<void> {
  // Verify tag exists and belongs to workspace
  const tag = await prisma.linkTag.findFirst({
    where: { id, workspaceId },
  });

  if (!tag) {
    throw new Error("Link tag not found");
  }

  // Delete tag (cascade will delete linkTagAssignments)
  await prisma.linkTag.delete({ where: { id } });
}
