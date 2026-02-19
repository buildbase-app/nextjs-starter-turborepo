import { prisma } from "@cms/database";
import crypto from "crypto";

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
    },
  });

  if (webhooks.length === 0) return;

  const body = JSON.stringify({ trigger, data: payload, timestamp: new Date().toISOString() });

  await Promise.allSettled(
    webhooks.map(async webhook => {
      const signature = crypto.createHmac("sha256", webhook.secret).update(body).digest("hex");

      try {
        const response = await fetch(webhook.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Webhook-Signature": signature,
            "X-Webhook-Trigger": trigger,
          },
          body,
          signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
          await prisma.webhook.update({
            where: { id: webhook.id },
            data: { consecutiveFailures: { increment: 1 } },
          });
        } else {
          // Reset failures on success
          if (webhook.consecutiveFailures > 0) {
            await prisma.webhook.update({
              where: { id: webhook.id },
              data: { consecutiveFailures: 0 },
            });
          }
        }
      } catch {
        await prisma.webhook.update({
          where: { id: webhook.id },
          data: { consecutiveFailures: { increment: 1 } },
        });
      }
    })
  );
}
