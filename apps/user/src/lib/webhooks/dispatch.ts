import { prisma } from "@cms/database";
import crypto from "crypto";
import { defaultQStashClient } from "@cms/qstash/factory";
import {
  getCachedWorkspaceWebhooks,
  cacheWorkspaceWebhooks,
  invalidateWorkspaceWebhookCache,
  type CachedWebhook,
} from "./cache";

/**
 * Valid webhook trigger events
 */
export const WEBHOOK_TRIGGERS = [
  "link.created",
  "link.updated",
  "link.deleted",
  "link.clicked",
  "lead.created",
  "sale.created",
  "customer.created",
] as const;

export type WebhookTrigger = (typeof WEBHOOK_TRIGGERS)[number];

/**
 * Dispatch webhook with caching support
 */
export async function dispatchWebhook(
  trigger: string,
  workspaceId: string,
  payload: Record<string, unknown>
): Promise<void> {
  // Try to get webhooks from cache first
  let webhooks: CachedWebhook[] | null = await getCachedWorkspaceWebhooks(workspaceId, trigger);

  // If not cached, fetch from database
  if (!webhooks) {
    const dbWebhooks = await prisma.webhook.findMany({
      where: {
        workspaceId,
        triggers: { has: trigger },
        disabledAt: null,
        // Filter by receiver type if set (null means receives all)
        OR: [{ receiver: null }, { receiver: "" }, { receiver: trigger.split(".")[0] }],
      },
      select: {
        id: true,
        url: true,
        secret: true,
        triggers: true,
        disabledAt: true,
        receiver: true,
        consecutiveFailures: true,
      },
    });

    if (dbWebhooks.length === 0) {
      // Cache empty result to avoid repeated DB queries
      await cacheWorkspaceWebhooks(workspaceId, trigger, []);
      return;
    }

    // Transform to cached format
    webhooks = dbWebhooks.map(w => ({
      id: w.id,
      url: w.url,
      secret: w.secret,
      triggers: w.triggers,
      disabledAt: w.disabledAt?.toISOString() || null,
      receiver: w.receiver,
    }));

    // Cache the webhooks
    await cacheWorkspaceWebhooks(workspaceId, trigger, webhooks);
  }

  if (webhooks.length === 0) return;

  const body = { trigger, data: payload, timestamp: new Date().toISOString() };
  const bodyStr = JSON.stringify(body);

  await Promise.allSettled(
    webhooks.map(async webhook => {
      // Skip if webhook is disabled
      if (webhook.disabledAt) {
        return;
      }

      const signature = crypto.createHmac("sha256", webhook.secret).update(bodyStr).digest("hex");

      try {
        await defaultQStashClient.publishJSON({
          url: webhook.url,
          body,
          headers: {
            "X-Webhook-Signature": signature,
            "X-Webhook-Trigger": trigger,
          },
          retries: 3,
          failureCallback: `${process.env.NEXT_PUBLIC_APP_URL || ""}/api/webhooks/failure-callback`,
        });

        // Reset failures on successful publish and invalidate cache
        const dbWebhook = await prisma.webhook.findUnique({
          where: { id: webhook.id },
          select: { consecutiveFailures: true },
        });

        if (dbWebhook && dbWebhook.consecutiveFailures > 0) {
          await prisma.webhook.update({
            where: { id: webhook.id },
            data: { consecutiveFailures: 0 },
          });
          // Invalidate cache so next fetch gets updated failure count
          await invalidateWorkspaceWebhookCache(workspaceId, trigger);
        }
      } catch (error) {
        // QStash publish failed (e.g., QStash service down)
        await prisma.webhook.update({
          where: { id: webhook.id },
          data: { consecutiveFailures: { increment: 1 } },
        });
        // Invalidate cache so next fetch gets updated failure count
        await invalidateWorkspaceWebhookCache(workspaceId, trigger);
      }
    })
  );
}
