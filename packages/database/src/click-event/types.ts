/**
 * @cms/database - Click Event Types
 */

export interface RecordClickInput {
  linkId: string;
  workspaceId: string;
  identityHash: string;
  country?: string;
  region?: string;
  city?: string;
  device?: string;
  browser?: string;
  os?: string;
  referer?: string;
  refererUrl?: string;
  trigger?: "link" | "qr";
  variantUrl?: string;
  isBot?: boolean;
}

export interface ClickStatsFilters {
  workspaceId: string;
  linkId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  country?: string;
  device?: string;
  browser?: string;
  os?: string;
  referer?: string;
  trigger?: "link" | "qr";
  variantUrl?: string;
}

export interface GroupedClickStat {
  key: string;
  clicks: number;
}

export interface TimeseriesPoint {
  date: string;
  clicks: number;
}
