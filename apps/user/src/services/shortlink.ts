/**
 * Short Link API Service
 *
 * Client-side API for interacting with short link endpoints.
 * Handles links, link tags, link folders, and bulk operations.
 */

import { ApiController } from "@cms/http-client/controller";
import { HttpClientConfig } from "@cms/http-client/types";
import { env } from "@cms/env";

/**
 * Default HTTP client configuration for shortlink service
 */
const getDefaultConfig = (): HttpClientConfig => {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : env.NEXT_PUBLIC_USER_APP_URL;

  return {
    serverUrl: `${baseUrl}/api`,
    secretKey: env.NEXT_PUBLIC_API_SECRET,
    encryptData: false,
    storageKeys: {
      TOKEN: "token",
    },
  };
};

// ============================================================================
// Types
// ============================================================================

export interface ILink {
  id: string;
  url: string;
  key: string;
  domain: string;
  shortLink: string;
  title?: string | null;
  description?: string | null;
  image?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  expiresAt?: string | null;
  expiredUrl?: string | null;
  password?: string | null;
  archived: boolean;
  folderId?: string | null;
  clicks: number;
  lastClickedAt?: string | null;
  tags?: ILinkTag[];
  folder?: ILinkFolder | null;
  createdAt: string;
  updatedAt: string;
}

export interface ILinkTag {
  id: string;
  name: string;
  color?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ILinkFolder {
  id: string;
  name: string;
  description?: string | null;
  _count?: { links: number };
  createdAt: string;
  updatedAt: string;
}

export interface IPaginationResponse<T> {
  docs: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ILinkListParams {
  $page?: number;
  $limit?: number;
  folderId?: string | null;
  tagIds?: string[];
  search?: string;
  archived?: boolean;
  domain?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface ILinkTagListParams {
  $page?: number;
  $limit?: number;
  search?: string;
}

export interface ILinkFolderListParams {
  $page?: number;
  $limit?: number;
  search?: string;
}

export interface IBulkOperationResult {
  successCount: number;
  failureCount: number;
  errors?: Array<{ linkId: string; error: string }>;
}

export type AnalyticsType =
  | "count"
  | "timeseries"
  | "countries"
  | "devices"
  | "browsers"
  | "referrers"
  | "os"
  | "triggers"
  | "top-links";

export interface IAnalyticsParams {
  type: AnalyticsType;
  linkId?: string;
  dateFrom?: string;
  dateTo?: string;
  country?: string;
  device?: string;
  browser?: string;
  os?: string;
  referer?: string;
  trigger?: "link" | "qr";
}

export interface IGroupedClickStat {
  key: string;
  clicks: number;
}

export interface ITimeseriesPoint {
  date: string;
  clicks: number;
}

export interface ILinkComment {
  id: string;
  content: string;
  userId: string;
  userName?: string;
  userImage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ILinkComment {
  id: string;
  content: string;
  userId: string;
  userName?: string;
  createdAt: string;
  updatedAt: string;
}

export class ShortLinkService extends ApiController {
  protected urlPath = "/links";

  constructor() {
    super(getDefaultConfig());
  }

  // ============================================================================
  // Links
  // ============================================================================

  async getLinks(params?: ILinkListParams): Promise<IPaginationResponse<ILink>> {
    const query: Record<string, string> = {};

    if (params?.$page) query.$page = String(params.$page);
    if (params?.$limit) query.$limit = String(params.$limit);
    if (params?.folderId !== undefined) {
      query.folderId = params.folderId === null ? "null" : params.folderId;
    }
    if (params?.tagIds?.length) query.tagIds = params.tagIds.join(",");
    if (params?.search) query.search = params.search;
    if (params?.archived !== undefined) query.archived = String(params.archived);
    if (params?.domain) query.domain = params.domain;
    if (params?.sortBy) query.sortBy = params.sortBy;
    if (params?.sortOrder) query.sortOrder = params.sortOrder;

    const response = await this.get("/links", query);
    return response.data.data;
  }

  async getLink(linkId: string): Promise<ILink> {
    const response = await this.get(`/links/${linkId}`, {}, {});
    return response.data.data;
  }

  async createLink(params: {
    url: string;
    key?: string;
    domain?: string;
    title?: string;
    description?: string;
    image?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string;
    utmContent?: string;
    expiresAt?: string;
    expiredUrl?: string;
    password?: string;
    folderId?: string | null;
    tagIds?: string[];
  }): Promise<ILink> {
    const response = await this.post("/links", {}, {}, params);
    return response.data.data;
  }

  async updateLink(
    linkId: string,
    params: {
      url?: string;
      key?: string;
      domain?: string;
      title?: string;
      description?: string;
      image?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmTerm?: string;
      utmContent?: string;
      expiresAt?: string;
      expiredUrl?: string;
      password?: string;
      archived?: boolean;
      folderId?: string | null;
      tagIds?: string[];
    }
  ): Promise<ILink> {
    const response = await this.patch(`/links/${linkId}`, {}, {}, params);
    return response.data.data;
  }

  async deleteLink(linkId: string): Promise<void> {
    await this.delete(`/links/${linkId}`, {}, {});
  }

  async duplicateLink(linkId: string): Promise<ILink> {
    const response = await this.post(`/links/${linkId}/duplicate`, {}, {}, {});
    return response.data.data;
  }

  // ============================================================================
  // Link Tags
  // ============================================================================

  async getLinkTags(params?: ILinkTagListParams): Promise<IPaginationResponse<ILinkTag>> {
    const query: Record<string, string> = {};

    if (params?.$page) query.$page = String(params.$page);
    if (params?.$limit) query.$limit = String(params.$limit);
    if (params?.search) query.search = params.search;

    const response = await this.get("/link-tags", query);
    return response.data.data;
  }

  async getLinkTag(tagId: string): Promise<ILinkTag> {
    const response = await this.get(`/link-tags/${tagId}`, {}, {});
    return response.data.data;
  }

  async createLinkTag(params: { name: string; color?: string }): Promise<ILinkTag> {
    const response = await this.post("/link-tags", {}, {}, params);
    return response.data.data;
  }

  async updateLinkTag(tagId: string, params: { name?: string; color?: string }): Promise<ILinkTag> {
    const response = await this.patch(`/link-tags/${tagId}`, {}, {}, params);
    return response.data.data;
  }

  async deleteLinkTag(tagId: string): Promise<void> {
    await this.delete(`/link-tags/${tagId}`, {}, {});
  }

  async assignTagsToLink(linkId: string, tagIds: string[]): Promise<{ tags: ILinkTag[] }> {
    const response = await this.post(`/links/${linkId}/tags`, {}, {}, { tagIds });
    return response.data.data;
  }

  async removeTagsFromLink(linkId: string, tagIds: string[]): Promise<void> {
    await this.delete(`/links/${linkId}/tags`, { tagIds: tagIds.join(",") }, {});
  }

  // ============================================================================
  // Link Folders
  // ============================================================================

  async getLinkFolders(params?: ILinkFolderListParams): Promise<IPaginationResponse<ILinkFolder>> {
    const query: Record<string, string> = {};

    if (params?.$page) query.$page = String(params.$page);
    if (params?.$limit) query.$limit = String(params.$limit);
    if (params?.search) query.search = params.search;

    const response = await this.get("/link-folders", query);
    return response.data.data;
  }

  async getLinkFolder(folderId: string): Promise<ILinkFolder> {
    const response = await this.get(`/link-folders/${folderId}`, {}, {});
    return response.data.data;
  }

  async createLinkFolder(params: { name: string; description?: string }): Promise<ILinkFolder> {
    const response = await this.post("/link-folders", {}, {}, params);
    return response.data.data;
  }

  async updateLinkFolder(folderId: string, params: { name?: string; description?: string }): Promise<ILinkFolder> {
    const response = await this.patch(`/link-folders/${folderId}`, {}, {}, params);
    return response.data.data;
  }

  async deleteLinkFolder(folderId: string): Promise<void> {
    await this.delete(`/link-folders/${folderId}`, {}, {});
  }

  // ============================================================================
  // Bulk Operations
  // ============================================================================

  async bulkOperation(params: {
    action: "delete" | "archive" | "unarchive" | "move" | "assignTags" | "removeTags";
    linkIds: string[];
    folderId?: string | null;
    tagIds?: string[];
  }): Promise<IBulkOperationResult> {
    const response = await this.post("/links/bulk", {}, {}, params);
    return response.data.data;
  }

  // ============================================================================
  // Link Comments
  // ============================================================================

  async getLinkComments(linkId: string): Promise<ILinkComment[]> {
    const response = await this.get(`/links/${linkId}/comments`, {}, {});
    return response.data.data;
  }

  async createLinkComment(linkId: string, content: string): Promise<ILinkComment> {
    const response = await this.post(`/links/${linkId}/comments`, {}, {}, { content });
    return response.data.data;
  }

  // ============================================================================
  // Export
  // ============================================================================

  async exportLinks(params?: ILinkListParams): Promise<Blob> {
    const query: Record<string, string> = {};
    if (params?.search) query.search = params.search;
    if (params?.domain) query.domain = params.domain;
    if (params?.tagIds?.length) query.tagIds = params.tagIds.join(",");
    if (params?.archived !== undefined) query.archived = String(params.archived);
    if (params?.folderId !== undefined) query.folderId = params.folderId === null ? "null" : params.folderId;

    const response = await this.get("/links/export", query);
    return response.data;
  }

  // ============================================================================
  // Analytics
  // ============================================================================

  // ============================================================================
  // Link Comments
  // ============================================================================

  async getLinkComments(linkId: string): Promise<ILinkComment[]> {
    const response = await this.get(`/links/${linkId}/comments`, {}, {});
    return response.data.data;
  }

  async createLinkComment(linkId: string, content: string): Promise<ILinkComment> {
    const response = await this.post(`/links/${linkId}/comments`, {}, {}, { content });
    return response.data.data;
  }

  // ============================================================================
  // Export
  // ============================================================================

  async exportLinks(params?: ILinkListParams): Promise<Blob> {
    const query: Record<string, string> = {};
    if (params?.search) query.search = params.search;
    if (params?.domain) query.domain = params.domain;
    if (params?.tagIds?.length) query.tagIds = params.tagIds.join(",");
    if (params?.archived !== undefined) query.archived = String(params.archived);
    if (params?.folderId !== undefined) query.folderId = params.folderId === null ? "null" : params.folderId!;

    const response = await this.get("/links/export", query, {});
    return response.data;
  }

  // ============================================================================
  // Analytics
  // ============================================================================

  async getAnalytics(params: IAnalyticsParams): Promise<unknown> {
    const query: Record<string, string> = {};

    query.type = params.type;
    if (params.linkId) query.linkId = params.linkId;
    if (params.dateFrom) query.dateFrom = params.dateFrom;
    if (params.dateTo) query.dateTo = params.dateTo;
    if (params.country) query.country = params.country;
    if (params.device) query.device = params.device;
    if (params.browser) query.browser = params.browser;
    if (params.os) query.os = params.os;
    if (params.referer) query.referer = params.referer;
    if (params.trigger) query.trigger = params.trigger;

    const response = await this.get("/analytics", query);
    return response.data.data;
  }
}
