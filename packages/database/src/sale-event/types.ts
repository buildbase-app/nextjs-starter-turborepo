export interface CreateSaleEventInput {
  clickId?: string;
  linkId: string;
  customerId: string;
  workspaceId: string;
  eventName?: string;
  amount: number;
  currency?: string;
  metadata?: Record<string, unknown>;
}
