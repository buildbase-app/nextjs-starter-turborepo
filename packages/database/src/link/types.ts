/**
 * @cms/database - Link Types
 */

export interface CreateLinkInput {
  domain: string;
  key?: string;
  url: string;
  title?: string;
  description?: string;
  image?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  expiresAt?: Date;
  expiredUrl?: string;
  password?: string;
  proxy?: boolean;
  publicStats?: boolean;
  ios?: string;
  android?: string;
  geo?: Record<string, string>;
  testVariants?: Array<{ url: string; percentage: number }>;
  rewrite?: boolean;
  doIndex?: boolean;
  video?: string;
  externalId?: string;
  tenantId?: string;
  ref?: string;
  trackConversion?: boolean;
  folderId?: string;
  tagIds?: string[];
  workspaceId: string;
  userId: string;
}

export interface UpdateLinkInput {
  url?: string;
  key?: string;
  title?: string;
  description?: string;
  image?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  expiresAt?: Date | null;
  expiredUrl?: string | null;
  password?: string | null;
  proxy?: boolean;
  publicStats?: boolean;
  testVariants?: Array<{ url: string; percentage: number }> | null;
  testStartedAt?: Date | null;
  testCompletedAt?: Date | null;
  rewrite?: boolean;
  doIndex?: boolean;
  video?: string | null;
  disabledAt?: Date | null;
  externalId?: string | null;
  tenantId?: string | null;
  ref?: string | null;
  linkRetentionCleanupDisabledAt?: Date | null;
  trackConversion?: boolean;
  ios?: string | null;
  android?: string | null;
  geo?: Record<string, string> | null;
  archived?: boolean;
  folderId?: string | null;
  tagIds?: string[];
}

export interface ListLinksOptions {
  workspaceId: string;
  folderId?: string | null;
  tagIds?: string[];
  search?: string;
  archived?: boolean;
  domain?: string;
  userId?: string;
  tenantId?: string;
  externalIds?: string[];
  sortBy?: "createdAt" | "clicks" | "lastClicked" | "updatedAt";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface PaginatedLinks {
  docs: LinkWithDetails[];
  totalDocs: number;
  limit: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface LinkWithDetails {
  id: string;
  domain: string;
  key: string;
  url: string;
  shortLink: string;
  title: string | null;
  description: string | null;
  image: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  archived: boolean;
  expiresAt: string | null;
  expiredUrl: string | null;
  password: string | null;
  proxy: boolean;
  publicStats: boolean;
  ios: string | null;
  android: string | null;
  geo: Record<string, string> | null;
  testVariants: Array<{ url: string; percentage: number }> | null;
  testStartedAt: string | null;
  testCompletedAt: string | null;
  rewrite: boolean;
  doIndex: boolean;
  video: string | null;
  disabledAt: string | null;
  externalId: string | null;
  tenantId: string | null;
  ref: string | null;
  linkRetentionCleanupDisabledAt: string | null;
  folderId: string | null;
  clicks: number;
  lastClicked: string | null;
  leads: number;
  conversions: number;
  sales: number;
  saleAmount: number;
  lastLeadAt: string | null;
  lastConversionAt: string | null;
  trackConversion: boolean;
  folder: { id: string; name: string } | null;
  tags: Array<{ id: string; name: string; slug: string; color: string | null }>;
  createdAt: string;
  updatedAt: string;
}
