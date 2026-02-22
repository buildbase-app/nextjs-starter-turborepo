/**
 * @cms/database - Domain Types
 */

export interface CreateDomainInput {
  slug: string;
  workspaceId: string;
  placeholder?: string | null;
  expiredUrl?: string | null;
  notFoundUrl?: string | null;
  caseSensitive?: boolean;
}

export interface UpdateDomainInput {
  primary?: boolean;
  placeholder?: string | null;
  expiredUrl?: string | null;
  notFoundUrl?: string | null;
  caseSensitive?: boolean;
  logo?: string | null;
  linkRetentionDays?: number | null;
  appleAppSiteAssociation?: Record<string, unknown> | null;
  assetLinks?: Record<string, unknown>[] | null;
  archived?: boolean;
}

export interface DomainWithDetails {
  id: string;
  slug: string;
  verified: boolean;
  primary: boolean;
  placeholder: string | null;
  expiredUrl: string | null;
  notFoundUrl: string | null;
  caseSensitive: boolean;
  logo: string | null;
  linkRetentionDays: number | null;
  appleAppSiteAssociation: Record<string, unknown> | null;
  assetLinks: Record<string, unknown>[] | null;
  archived: boolean;
  lastChecked: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DomainVerificationStatus {
  slug: string;
  verified: boolean;
  misconfigured: boolean;
  conflicts: Array<{ name: string; type: string; value: string }>;
  dnsType: "A" | "CNAME";
  dnsName: string;
  dnsValue: string;
}
