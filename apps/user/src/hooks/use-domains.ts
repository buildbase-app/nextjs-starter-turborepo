"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { API } from "@/services";
import type { IDomain } from "@/services/domain";

// ============================================================================
// Query Keys
// ============================================================================

export const domainKeys = {
  all: ["domains"] as const,
  list: () => [...domainKeys.all, "list"] as const,
  detail: (id: string) => [...domainKeys.all, "detail", id] as const,
} as const;

// ============================================================================
// Domain Hooks
// ============================================================================

export function useDomains() {
  return useQuery({
    queryKey: domainKeys.list(),
    queryFn: () => API.domain.listDomains(),
  });
}

export function useDomain(id: string, enabled = true) {
  return useQuery({
    queryKey: domainKeys.detail(id),
    queryFn: () => API.domain.getDomain(id),
    enabled: enabled && !!id,
  });
}

export function useCreateDomain() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: Parameters<typeof API.domain.createDomain>[0]) => API.domain.createDomain(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: domainKeys.list() });
    },
  });
}

export function useUpdateDomain() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...params }: { id: string } & Parameters<typeof API.domain.updateDomain>[1]) =>
      API.domain.updateDomain(id, params),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: domainKeys.list() });
      queryClient.invalidateQueries({ queryKey: domainKeys.detail(variables.id) });
    },
  });
}

export function useDeleteDomain() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.domain.deleteDomain(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: domainKeys.list() });
    },
  });
}

export function useVerifyDomain() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.domain.verifyDomain(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: domainKeys.list() });
      queryClient.invalidateQueries({ queryKey: domainKeys.detail(id) });
    },
  });
}
