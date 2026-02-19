/**
 * @cms/database - Create UTM Template
 */

import { prisma } from "../index";
import type { UtmTemplate } from "@prisma/client";
import type { CreateUtmTemplateInput } from "./types";

export async function createUtmTemplate(data: CreateUtmTemplateInput): Promise<UtmTemplate> {
  return prisma.utmTemplate.create({
    data: {
      name: data.name,
      utmSource: data.utmSource ?? null,
      utmMedium: data.utmMedium ?? null,
      utmCampaign: data.utmCampaign ?? null,
      utmTerm: data.utmTerm ?? null,
      utmContent: data.utmContent ?? null,
      ref: data.ref ?? null,
      workspaceId: data.workspaceId,
      userId: data.userId,
    },
  });
}
