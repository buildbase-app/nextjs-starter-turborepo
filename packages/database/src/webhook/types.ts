/**
 * Valid webhook receiver types for filtering which events a webhook receives.
 * null/empty = receives all matching triggers.
 */
export const WEBHOOK_RECEIVER_TYPES = ["link", "lead", "sale", "customer"] as const;
export type WebhookReceiverType = (typeof WEBHOOK_RECEIVER_TYPES)[number];

export interface CreateWebhookInput {
  name: string;
  url: string;
  secret: string;
  triggers: string[];
  receiver?: string;
  workspaceId: string;
}

export interface UpdateWebhookInput {
  name?: string;
  url?: string;
  secret?: string;
  triggers?: string[];
  receiver?: string | null;
}

export interface WebhookWithDetails {
  id: string;
  name: string;
  url: string;
  secret: string;
  triggers: string[];
  receiver: string | null;
  consecutiveFailures: number;
  lastFailedAt: string | null;
  disabledAt: string | null;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
}
