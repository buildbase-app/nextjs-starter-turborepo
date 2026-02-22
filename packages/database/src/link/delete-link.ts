/**
 * @cms/database - Delete Link
 */

import { prisma } from "../index";

/**
 * Delete a link by ID
 */
export async function deleteLink(id: string, workspaceId: string): Promise<void> {
  // Verify link exists and belongs to workspace
  const link = await prisma.link.findFirst({
    where: { id, workspaceId },
  });

  if (!link) {
    throw new Error("Link not found");
  }

  // Delete link (cascade will handle LinkTagAssignment and ClickEvent)
  await prisma.link.delete({ where: { id } });
}
