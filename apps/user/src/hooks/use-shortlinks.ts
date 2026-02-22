"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { API } from "@/services";
import type {
  ILink,
  ILinkTag,
  ILinkFolder,
  ILinkListParams,
  ILinkTagListParams,
  ILinkFolderListParams,
} from "@/services/shortlink";

// ============================================================================
// Query Keys
// ============================================================================

export const shortLinkKeys = {
  all: ["shortlinks"] as const,
  links: () => [...shortLinkKeys.all, "links"] as const,
  linkList: (params?: ILinkListParams) => [...shortLinkKeys.links(), "list", params] as const,
  linkDetail: (id: string) => [...shortLinkKeys.links(), "detail", id] as const,
  linkComments: (linkId: string) => [...shortLinkKeys.links(), "comments", linkId] as const,
  tags: () => [...shortLinkKeys.all, "tags"] as const,
  tagList: (params?: ILinkTagListParams) => [...shortLinkKeys.tags(), "list", params] as const,
  tagDetail: (id: string) => [...shortLinkKeys.tags(), "detail", id] as const,
  folders: () => [...shortLinkKeys.all, "folders"] as const,
  folderList: (params?: ILinkFolderListParams) => [...shortLinkKeys.folders(), "list", params] as const,
  folderDetail: (id: string) => [...shortLinkKeys.folders(), "detail", id] as const,
} as const;

// ============================================================================
// Link Hooks
// ============================================================================

export function useLinks(params?: ILinkListParams) {
  return useQuery({
    queryKey: shortLinkKeys.linkList(params),
    queryFn: () => API.shortLink.getLinks(params),
  });
}

export function useLink(id: string, enabled = true) {
  return useQuery({
    queryKey: shortLinkKeys.linkDetail(id),
    queryFn: () => API.shortLink.getLink(id),
    enabled: enabled && !!id,
  });
}

export function useCreateLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: Parameters<typeof API.shortLink.createLink>[0]) => API.shortLink.createLink(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
    },
  });
}

export function useUpdateLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...params }: { id: string } & Parameters<typeof API.shortLink.updateLink>[1]) =>
      API.shortLink.updateLink(id, params),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.linkDetail(variables.id) });
    },
  });
}

export function useDeleteLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.shortLink.deleteLink(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
    },
  });
}

export function useDuplicateLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.shortLink.duplicateLink(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
    },
  });
}

export function useTransferLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, newWorkspaceId }: { linkId: string; newWorkspaceId: string }) =>
      API.shortLink.transferLink(linkId, newWorkspaceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
    },
  });
}

export function useSyncLinks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (links: Array<{ domain: string; key: string }>) => API.shortLink.syncLinks(links),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
    },
  });
}

// ============================================================================
// Bulk Operations Hook
// ============================================================================

export function useBulkLinkOperation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: Parameters<typeof API.shortLink.bulkOperation>[0]) => API.shortLink.bulkOperation(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
    },
  });
}

// ============================================================================
// Link Tag Hooks
// ============================================================================

export function useLinkTags(params?: ILinkTagListParams) {
  return useQuery({
    queryKey: shortLinkKeys.tagList(params),
    queryFn: () => API.shortLink.getLinkTags(params),
  });
}

export function useCreateLinkTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { name: string; color?: string }) => API.shortLink.createLinkTag(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.tags() });
    },
  });
}

export function useUpdateLinkTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...params }: { id: string; name?: string; color?: string }) =>
      API.shortLink.updateLinkTag(id, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.tags() });
    },
  });
}

export function useDeleteLinkTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.shortLink.deleteLinkTag(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.tags() });
    },
  });
}

export function useAssignTagsToLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, tagIds }: { linkId: string; tagIds: string[] }) =>
      API.shortLink.assignTagsToLink(linkId, tagIds),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.linkDetail(variables.linkId) });
    },
  });
}

export function useRemoveTagsFromLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, tagIds }: { linkId: string; tagIds: string[] }) =>
      API.shortLink.removeTagsFromLink(linkId, tagIds),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.linkDetail(variables.linkId) });
    },
  });
}

// ============================================================================
// Link Folder Hooks
// ============================================================================

export function useLinkFolders(params?: ILinkFolderListParams) {
  return useQuery({
    queryKey: shortLinkKeys.folderList(params),
    queryFn: () => API.shortLink.getLinkFolders(params),
  });
}

export function useCreateLinkFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { name: string; description?: string }) => API.shortLink.createLinkFolder(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.folders() });
    },
  });
}

export function useUpdateLinkFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...params }: { id: string; name?: string; description?: string }) =>
      API.shortLink.updateLinkFolder(id, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.folders() });
    },
  });
}

export function useDeleteLinkFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.shortLink.deleteLinkFolder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.folders() });
      // Invalidate links too since folder deletion may affect them
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.links() });
    },
  });
}

// ============================================================================
// Link Comment Hooks
// ============================================================================

export function useLinkComments(linkId: string) {
  return useQuery({
    queryKey: shortLinkKeys.linkComments(linkId),
    queryFn: () => API.shortLink.getLinkComments(linkId),
    enabled: !!linkId,
  });
}

export function useCreateLinkComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, content }: { linkId: string; content: string }) =>
      API.shortLink.createLinkComment(linkId, content),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: shortLinkKeys.linkComments(variables.linkId) });
    },
  });
}
