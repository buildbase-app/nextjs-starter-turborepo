/**
 * @cms/database - Delete ApiToken
 */

import { prisma } from "../index";

/**
 * Delete an API token by ID (scoped to workspace for safety)
 */
export async function deleteApiToken(id: string, workspaceId: string): Promise<boolean> {
  const token = await prisma.apiToken.findFirst({
    where: { id, workspaceId },
    select: { id: true },
  });

  if (!token) return false;

  await prisma.apiToken.delete({ where: { id } });
  return true;
}
