/**
 * @cms/database - Delete UTM Template
 */

import { prisma } from "../index";

export async function deleteUtmTemplate(id: string, workspaceId: string): Promise<void> {
  const existing = await prisma.utmTemplate.findFirst({
    where: { id, workspaceId },
  });

  if (!existing) {
    throw new Error("UTM template not found");
  }

  await prisma.utmTemplate.delete({ where: { id } });
}
