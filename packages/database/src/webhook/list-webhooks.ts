import { prisma } from "../index";
import type { WebhookWithDetails } from "./types";
import { transformWebhook } from "./get-webhook";

export async function listWebhooks(workspaceId: string): Promise<WebhookWithDetails[]> {
  const webhooks = await prisma.webhook.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
  });
  return webhooks.map(transformWebhook);
}
