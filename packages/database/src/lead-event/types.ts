export interface CreateLeadEventInput {
  clickId?: string;
  linkId: string;
  customerId: string;
  workspaceId: string;
  eventName?: string;
  metadata?: Record<string, unknown>;
}
