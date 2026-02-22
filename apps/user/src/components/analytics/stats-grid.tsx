"use client";

import { useClickCount, type AnalyticsQueryParams } from "@/hooks/use-analytics";

interface StatsGridProps {
  queryParams: AnalyticsQueryParams;
}

export function StatsGrid({ queryParams }: StatsGridProps) {
  const { data: count, isLoading, isError } = useClickCount(queryParams);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="rounded-lg border bg-card p-4 shadow-sm">
        <p className="text-sm text-muted-foreground">Total Clicks</p>
        {isLoading ? (
          <div className="mt-1 h-8 w-24 animate-pulse rounded bg-muted" />
        ) : isError ? (
          <p className="text-2xl font-bold text-destructive">--</p>
        ) : (
          <p className="text-2xl font-bold">
            {typeof count === "number" ? count.toLocaleString() : "0"}
          </p>
        )}
      </div>
    </div>
  );
}
