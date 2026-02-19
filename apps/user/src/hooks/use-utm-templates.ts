"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { API } from "@/services";

export const utmTemplateKeys = {
  all: ["utm-templates"] as const,
  list: () => [...utmTemplateKeys.all, "list"] as const,
  detail: (id: string) => [...utmTemplateKeys.all, "detail", id] as const,
} as const;

export function useUtmTemplates() {
  return useQuery({
    queryKey: utmTemplateKeys.list(),
    queryFn: () => API.utmTemplate.getTemplates(),
  });
}

export function useCreateUtmTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: Parameters<typeof API.utmTemplate.createTemplate>[0]) =>
      API.utmTemplate.createTemplate(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: utmTemplateKeys.list() });
    },
  });
}

export function useUpdateUtmTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...params }: { id: string } & Parameters<typeof API.utmTemplate.updateTemplate>[1]) =>
      API.utmTemplate.updateTemplate(id, params),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: utmTemplateKeys.list() });
      queryClient.invalidateQueries({ queryKey: utmTemplateKeys.detail(variables.id) });
    },
  });
}

export function useDeleteUtmTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.utmTemplate.deleteTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: utmTemplateKeys.list() });
    },
  });
}
