/**
 * @cms/database - Delete Domain
 */

import { prisma } from "../index";
import { removeDomainFromVercel } from "./vercel-api";

/**
 * Delete a domain by ID
 */
export async function deleteDomain(id: string, workspaceId: string): Promise<void> {
  // Verify domain exists and belongs to workspace
  const domain = await prisma.domain.findFirst({
    where: { id, workspaceId },
  });

  if (!domain) {
    throw new Error("Domain not found");
  }

  // Check that no links are using this domain
  const linkCount = await prisma.link.count({
    where: { domain: domain.slug, workspaceId },
  });

  if (linkCount > 0) {
    throw new Error(
      `Cannot delete domain "${domain.slug}" because it is used by ${linkCount} link(s). Reassign or delete those links first.`
    );
  }

  // Remove domain from Vercel
  await removeDomainFromVercel(domain.slug);

  // Delete from database
  await prisma.domain.delete({ where: { id } });
}
