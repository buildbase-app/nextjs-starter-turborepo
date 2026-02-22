"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { API } from "@/services";
import type { ICustomerListParams } from "@/services/customer";

export const customerKeys = {
  all: ["customers"] as const,
  list: (params?: ICustomerListParams) => [...customerKeys.all, "list", params] as const,
  detail: (id: string) => [...customerKeys.all, "detail", id] as const,
  leads: (id: string) => [...customerKeys.all, "leads", id] as const,
  sales: (id: string) => [...customerKeys.all, "sales", id] as const,
} as const;

export function useCustomers(params?: ICustomerListParams) {
  return useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => API.customer.getCustomers(params),
  });
}

export function useCustomer(id: string, enabled = true) {
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => API.customer.getCustomer(id),
    enabled: enabled && !!id,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: Parameters<typeof API.customer.createCustomer>[0]) => API.customer.createCustomer(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.all });
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...params }: { id: string } & Parameters<typeof API.customer.updateCustomer>[1]) =>
      API.customer.updateCustomer(id, params),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: customerKeys.all });
      queryClient.invalidateQueries({ queryKey: customerKeys.detail(variables.id) });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => API.customer.deleteCustomer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.all });
    },
  });
}

export function useLeadEvents(customerId: string) {
  return useQuery({
    queryKey: customerKeys.leads(customerId),
    queryFn: () => API.customer.getLeadEvents(customerId),
    enabled: !!customerId,
  });
}

export function useSaleEvents(customerId: string) {
  return useQuery({
    queryKey: customerKeys.sales(customerId),
    queryFn: () => API.customer.getSaleEvents(customerId),
    enabled: !!customerId,
  });
}
