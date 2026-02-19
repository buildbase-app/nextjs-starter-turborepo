import { prisma } from "../index";
import type { UpdateWebhookInput } from "./types";

export async function updateWebhook(id: string, workspaceId: string, data: UpdateWebhookInput) {
  const existing = await prisma.webhook.findFirst({ where: { id, workspaceId } });
  if (!existing) throw new Error("Webhook not found");

  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.url !== undefined) updateData.url = data.url;
  if (data.secret !== undefined) updateData.secret = data.secret;
  if (data.triggers !== undefined) updateData.triggers = data.triggers;

  return prisma.webhook.update({ where: { id }, data: updateData });
}
