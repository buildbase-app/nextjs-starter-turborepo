import { prisma } from "@cms/database";
import crypto from "crypto";
import { defaultQStashClient } from "@cms/qstash/factory";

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

export async function dispatchWebhook(
  trigger: string,
  workspaceId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const webhooks = await prisma.webhook.findMany({
    where: {
      workspaceId,
      triggers: { has: trigger },
      disabledAt: null,
      // Filter by receiver type if set (null means receives all)
      OR: [{ receiver: null }, { receiver: "" }, { receiver: trigger.split(".")[0] }],
    },
  });

  if (webhooks.length === 0) return;

  const body = { trigger, data: payload, timestamp: new Date().toISOString() };
  const bodyStr = JSON.stringify(body);

  await Promise.allSettled(
    webhooks.map(async webhook => {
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

        // Reset failures on successful publish
        if (webhook.consecutiveFailures > 0) {
          await prisma.webhook.update({
            where: { id: webhook.id },
            data: { consecutiveFailures: 0 },
          });
        }
      } catch {
        // QStash publish failed (e.g., QStash service down)
        await prisma.webhook.update({
          where: { id: webhook.id },
          data: { consecutiveFailures: { increment: 1 } },
        });
      }
    })
  );
}
