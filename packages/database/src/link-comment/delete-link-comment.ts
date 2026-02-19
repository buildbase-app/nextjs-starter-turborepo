/**
 * @cms/database - Delete Link Comment
 */

import { prisma } from "../index";

/**
 * Delete a link comment. Only the comment author can delete.
 */
export async function deleteLinkComment(id: string, userId: string, workspaceId: string): Promise<void> {
  const comment = await prisma.linkComment.findFirst({
    where: { id, workspaceId },
  });

  if (!comment) {
    throw new Error("Comment not found");
  }

  if (comment.userId !== userId) {
    throw new Error("Only the comment author can delete this comment");
  }

  await prisma.linkComment.delete({ where: { id } });
}
