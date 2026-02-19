import { prisma } from "../index";
import type { WebhookWithDetails } from "./types";

function transformWebhook(w: any): WebhookWithDetails {
  return {
    id: w.id,
    name: w.name,
    url: w.url,
    secret: w.secret,
    triggers: w.triggers,
    receiver: w.receiver ?? null,
    consecutiveFailures: w.consecutiveFailures,
    lastFailedAt: w.lastFailedAt instanceof Date ? w.lastFailedAt.toISOString() : (w.lastFailedAt ?? null),
    disabledAt: w.disabledAt instanceof Date ? w.disabledAt.toISOString() : (w.disabledAt ?? null),
    workspaceId: w.workspaceId,
    createdAt: w.createdAt instanceof Date ? w.createdAt.toISOString() : w.createdAt,
    updatedAt: w.updatedAt instanceof Date ? w.updatedAt.toISOString() : w.updatedAt,
  };
}

export { transformWebhook };

export async function getWebhookById(id: string, workspaceId: string): Promise<WebhookWithDetails | null> {
  const webhook = await prisma.webhook.findFirst({ where: { id, workspaceId } });
  if (!webhook) return null;
  return transformWebhook(webhook);
}
