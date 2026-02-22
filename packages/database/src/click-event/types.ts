/**
 * @cms/database - Click Event Types
 */

export interface RecordClickInput {
  linkId: string;
  workspaceId: string;
  identityHash: string;
  clickId?: string;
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
  continent?: string;
  latitude?: number;
  longitude?: number;
  browserVersion?: string;
  osVersion?: string;
  deviceVendor?: string;
  deviceModel?: string;
  vercelRegion?: string;
}

export interface ClickStatsFilters {
  workspaceId: string;
  linkId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  country?: string;
  city?: string;
  region?: string;
  device?: string;
  browser?: string;
  os?: string;
  referer?: string;
  refererUrl?: string;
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

export interface AnalyticsExportRow {
  timestamp: string;
  linkId: string;
  clickId: string;
  country: string;
  region: string;
  city: string;
  device: string;
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceVendor: string;
  deviceModel: string;
  referer: string;
  refererUrl: string;
  trigger: string;
  variantUrl: string | null;
  vercelRegion: string;
}
