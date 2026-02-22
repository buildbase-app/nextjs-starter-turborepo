import { prisma } from "../index";

export async function deleteWebhook(id: string, workspaceId: string): Promise<void> {
  const existing = await prisma.webhook.findFirst({ where: { id, workspaceId } });
  if (!existing) throw new Error("Webhook not found");
  await prisma.webhook.delete({ where: { id } });
}
