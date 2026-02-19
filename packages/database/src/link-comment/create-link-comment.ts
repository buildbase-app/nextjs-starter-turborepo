/**
 * @cms/database - Create Link Comment
 */

import { prisma } from "../index";
import type { LinkComment } from "@prisma/client";
import type { CreateLinkCommentInput } from "./types";

/**
 * Create a comment on a link
 */
export async function createLinkComment(data: CreateLinkCommentInput): Promise<LinkComment> {
  // Validate link exists and belongs to workspace
  const link = await prisma.link.findFirst({
    where: { id: data.linkId, workspaceId: data.workspaceId },
  });

  if (!link) {
    throw new Error("Link not found");
  }

  if (!data.content.trim()) {
    throw new Error("Comment content cannot be empty");
  }

  return prisma.linkComment.create({
    data: {
      content: data.content.trim(),
      linkId: data.linkId,
      userId: data.userId,
      workspaceId: data.workspaceId,
    },
  });
}
