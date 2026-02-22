/**
 * @cms/database - List UTM Templates
 */

import { prisma } from "../index";
import type { UtmTemplateWithDetails } from "./types";
import { transformUtmTemplate } from "./get-utm-template";

export async function listUtmTemplates(workspaceId: string): Promise<UtmTemplateWithDetails[]> {
  const templates = await prisma.utmTemplate.findMany({
    where: { workspaceId },
    orderBy: { name: "asc" },
  });

  return templates.map(transformUtmTemplate);
}
