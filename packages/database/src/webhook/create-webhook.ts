import { prisma } from "../index";
import type { CreateWebhookInput } from "./types";

export async function createWebhook(data: CreateWebhookInput) {
  return prisma.webhook.create({
    data: {
      name: data.name,
      url: data.url,
      secret: data.secret,
      triggers: data.triggers,
      receiver: data.receiver ?? null,
      workspaceId: data.workspaceId,
    },
  });
}
