"use client";

import { useQuery } from "@tanstack/react-query";
import { API } from "@/services";
import type { AnalyticsType, IGroupedClickStat, ITimeseriesPoint } from "@/services/shortlink";

// ============================================================================
// Query Keys
// ============================================================================

export const analyticsKeys = {
  all: ["analytics"] as const,
  type: (type: AnalyticsType, params?: AnalyticsQueryParams) =>
    [...analyticsKeys.all, type, params] as const,
} as const;

// ============================================================================
// Types
// ============================================================================

export interface AnalyticsQueryParams {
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

// ============================================================================
// Hooks
// ============================================================================

export function useClickCount(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: analyticsKeys.type("count", params),
    queryFn: () => API.shortLink.getAnalytics({ type: "count", ...params }) as Promise<number>,
  });
}

export function useTimeseries(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: analyticsKeys.type("timeseries", params),
    queryFn: () => API.shortLink.getAnalytics({ type: "timeseries", ...params }) as Promise<ITimeseriesPoint[]>,
  });
}

export function useGroupedAnalytics(type: AnalyticsType, params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: analyticsKeys.type(type, params),
    queryFn: () => API.shortLink.getAnalytics({ type, ...params }) as Promise<IGroupedClickStat[]>,
    enabled: type !== "count" && type !== "timeseries",
  });
}
