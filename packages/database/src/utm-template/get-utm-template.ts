/**
 * @cms/database - Get UTM Template
 */

import { prisma } from "../index";
import type { UtmTemplateWithDetails } from "./types";

function transformUtmTemplate(template: any): UtmTemplateWithDetails {
  return {
    id: template.id,
    name: template.name,
    utmSource: template.utmSource,
    utmMedium: template.utmMedium,
    utmCampaign: template.utmCampaign,
    utmTerm: template.utmTerm,
    utmContent: template.utmContent,
    ref: template.ref,
    workspaceId: template.workspaceId,
    userId: template.userId,
    createdAt: template.createdAt instanceof Date ? template.createdAt.toISOString() : template.createdAt,
    updatedAt: template.updatedAt instanceof Date ? template.updatedAt.toISOString() : template.updatedAt,
  };
}

export { transformUtmTemplate };

export async function getUtmTemplateById(id: string, workspaceId: string): Promise<UtmTemplateWithDetails | null> {
  const template = await prisma.utmTemplate.findFirst({
    where: { id, workspaceId },
  });

  if (!template) return null;
  return transformUtmTemplate(template);
}
