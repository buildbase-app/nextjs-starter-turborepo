import { z } from "zod";
import { WEBHOOK_TRIGGERS } from "@/lib/webhooks/dispatch";
import { WEBHOOK_RECEIVER_TYPES } from "@cms/database";

export const createWebhookSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be 100 characters or less"),
  url: z.string().url("Must be a valid URL"),
  triggers: z.array(z.enum(WEBHOOK_TRIGGERS)).min(1, "At least one trigger is required").max(WEBHOOK_TRIGGERS.length),
  receiver: z
    .enum(WEBHOOK_RECEIVER_TYPES)
    .nullish()
    .transform(v => v ?? null),
});

export const updateWebhookSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  url: z.string().url().optional(),
  triggers: z.array(z.enum(WEBHOOK_TRIGGERS)).min(1).max(WEBHOOK_TRIGGERS.length).optional(),
  receiver: z
    .enum(WEBHOOK_RECEIVER_TYPES)
    .nullish()
    .transform(v => v ?? null)
    .optional(),
});
