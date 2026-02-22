/**
 * @cms/database - Link Folder Types
 */

export interface CreateLinkFolderInput {
  name: string;
  description?: string;
  type?: "default" | "mega";
  workspaceId: string;
  userId: string;
}

export interface UpdateLinkFolderInput {
  name?: string;
  description?: string | null;
  type?: "default" | "mega";
}

export interface ListLinkFoldersOptions {
  workspaceId: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedLinkFolders {
  docs: Array<{
    id: string;
    name: string;
    description: string | null;
    type: string;
    _count: {
      links: number;
    };
    createdAt: string;
    updatedAt: string;
  }>;
  totalDocs: number;
  limit: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface LinkFolderWithDetails {
  id: string;
  name: string;
  description: string | null;
  type: string;
  _count: {
    links: number;
  };
  createdAt: string;
  updatedAt: string;
}
