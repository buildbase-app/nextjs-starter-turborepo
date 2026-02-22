/**
 * @cms/database - List Link Comments
 */

import { prisma } from "../index";
import type { LinkCommentWithUser } from "./types";

/**
 * List comments for a link, ordered by newest first
 */
export async function listLinkComments(linkId: string, workspaceId: string): Promise<LinkCommentWithUser[]> {
  const comments = await prisma.linkComment.findMany({
    where: { linkId, workspaceId },
    include: {
      user: {
        select: { id: true, name: true, image: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return comments.map(comment => ({
    id: comment.id,
    content: comment.content,
    linkId: comment.linkId,
    user: comment.user,
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  }));
}
