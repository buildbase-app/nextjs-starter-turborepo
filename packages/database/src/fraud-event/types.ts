export interface CreateFraudEventInput {
  linkId: string;
  workspaceId: string;
  type: string;
  ip?: string;
  userAgent?: string;
  referer?: string;
  country?: string;
  reason: string;
  metadata?: Record<string, unknown>;
}

export interface FraudEventFilters {
  workspaceId: string;
  linkId?: string;
  type?: string;
  dateFrom?: Date;
  dateTo?: Date;
}
