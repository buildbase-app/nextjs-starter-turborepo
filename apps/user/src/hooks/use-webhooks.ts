"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { API } from "@/services";

export const webhookKeys = {
  all: ["webhooks"] as const,
  list: () => [...webhookKeys.all, "list"] as const,
  detail: (id: string) => [...webhookKeys.all, "detail", id] as const,
} as const;

export function useWebhooks() {
  return useQuery({
    queryKey: webhookKeys.list(),
    queryFn: () => API.webhook.getWebhooks(),
  });
}

export function useWebhook(id: string, enabled = true) {
  return useQuery({
    queryKey: webhookKeys.detail(id),
    queryFn: () => API.webhook.getWebhook(id),
    enabled: enabled && !!id,
  });
}

export function useCreateWebhook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: Parameters<typeof API.webhook.createWebhook>[0]) => API.webhook.createWebhook(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: webhookKeys.list() });
    },
  });
}

export function useUpdateWebhook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...params }: { id: string } & Parameters<typeof API.webhook.updateWebhook>[1]) =>
      API.webhook.updateWebhook(id, params),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: webhookKeys.list() });
      queryClient.invalidateQueries({ queryKey: webhookKeys.detail(variables.id) });
    },
  });
}

export function useDeleteWebhook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.webhook.deleteWebhook(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: webhookKeys.list() });
    },
  });
}
