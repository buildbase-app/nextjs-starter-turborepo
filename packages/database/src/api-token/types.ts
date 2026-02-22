/**
 * @cms/database - ApiToken types
 */

export interface CreateApiTokenInput {
  workspaceId: string;
  name: string;
  scopes: string[];
  expiresAt?: Date;
  createdBy: string;
}

export interface ApiTokenPublic {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  lastUsedAt: Date | null;
  expiresAt: Date | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiTokenCreateResult extends ApiTokenPublic {
  /** Raw token — returned ONLY on creation, never stored in plain text */
  rawToken: string;
}

export const ALL_SCOPES = ["links:read", "links:write"] as const;
export type ApiTokenScope = (typeof ALL_SCOPES)[number];
