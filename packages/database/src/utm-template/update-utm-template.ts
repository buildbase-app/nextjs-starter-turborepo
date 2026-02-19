/**
 * @cms/database - Update UTM Template
 */

import { prisma } from "../index";
import type { UtmTemplate } from "@prisma/client";
import type { UpdateUtmTemplateInput } from "./types";

export async function updateUtmTemplate(
  id: string,
  workspaceId: string,
  data: UpdateUtmTemplateInput
): Promise<UtmTemplate> {
  const existing = await prisma.utmTemplate.findFirst({
    where: { id, workspaceId },
  });

  if (!existing) {
    throw new Error("UTM template not found");
  }

  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.utmSource !== undefined) updateData.utmSource = data.utmSource;
  if (data.utmMedium !== undefined) updateData.utmMedium = data.utmMedium;
  if (data.utmCampaign !== undefined) updateData.utmCampaign = data.utmCampaign;
  if (data.utmTerm !== undefined) updateData.utmTerm = data.utmTerm;
  if (data.utmContent !== undefined) updateData.utmContent = data.utmContent;
  if (data.ref !== undefined) updateData.ref = data.ref;

  return prisma.utmTemplate.update({
    where: { id },
    data: updateData,
  });
}
