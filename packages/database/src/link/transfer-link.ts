/**
 * @cms/database - Transfer Link
 */

import { prisma } from "../index";
import type { Link } from "@prisma/client";
import { getLinkById } from "./get-link";

export interface TransferLinkInput {
  linkId: string;
  currentWorkspaceId: string;
  newWorkspaceId: string;
}

/**
 * Transfer a link from one workspace to another
 * Resets all stats, tags, and folder when transferring
 */
export async function transferLink(data: TransferLinkInput): Promise<Link> {
  const { linkId, currentWorkspaceId, newWorkspaceId } = data;

  // Verify link exists and belongs to current workspace
  const link = await getLinkById(linkId, currentWorkspaceId);
  if (!link) {
    throw new Error("Link not found");
  }

  // Verify new workspace exists
  const newWorkspace = await prisma.workspace.findUnique({
    where: { id: newWorkspaceId },
    select: { id: true },
  });

  if (!newWorkspace) {
    throw new Error("New workspace not found");
  }

  if (newWorkspaceId === currentWorkspaceId) {
    throw new Error("Cannot transfer link to the same workspace");
  }

  // Transfer link in a transaction
  const updatedLink = await prisma.$transaction(async tx => {
    // Update link: reset stats, remove tags, remove folder
    const link = await tx.link.update({
      where: { id: linkId },
      data: {
        workspaceId: newWorkspaceId,
        // Reset all stats
        clicks: 0,
        leads: 0,
        conversions: 0,
        sales: 0,
        saleAmount: 0,
        lastClicked: null,
        lastLeadAt: null,
        lastConversionAt: null,
        // Remove folder
        folderId: null,
      },
    });

    // Remove all tag assignments
    await tx.linkTagAssignment.deleteMany({
      where: { linkId },
    });

    // Remove all webhooks associated with the link
    await tx.linkWebhook.deleteMany({
      where: { linkId },
    });

    return link;
  });

  return updatedLink;
}
