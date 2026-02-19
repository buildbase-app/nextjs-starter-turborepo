export interface CreateWebhookInput {
  name: string;
  url: string;
  secret: string;
  triggers: string[];
  workspaceId: string;
}

export interface UpdateWebhookInput {
  name?: string;
  url?: string;
  secret?: string;
  triggers?: string[];
}

export interface WebhookWithDetails {
  id: string;
  name: string;
  url: string;
  secret: string;
  triggers: string[];
  consecutiveFailures: number;
  disabledAt: string | null;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
}
