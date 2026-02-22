/**
 * @cms/database - Link Tag Types
 */

export interface CreateLinkTagInput {
  name: string;
  color?: string | null;
  workspaceId: string;
  userId: string;
}

export interface UpdateLinkTagInput {
  name?: string;
  color?: string | null;
}

export interface ListLinkTagsOptions {
  workspaceId: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedLinkTags {
  docs: Array<{
    id: string;
    name: string;
    slug: string;
    color: string | null;
    count: number;
    createdAt: string;
    updatedAt: string;
  }>;
  total: number;
  totalDocs: number;
  limit: number;
  page: number;
  totalPages: number;
}

export interface LinkTagWithDetails {
  id: string;
  name: string;
  slug: string;
  color: string | null;
  count: number;
  createdAt: string;
  updatedAt: string;
}
