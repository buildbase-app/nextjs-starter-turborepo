"use client";

import { useGroupedAnalytics, type AnalyticsQueryParams } from "@/hooks/use-analytics";

interface TopLinksListProps {
  queryParams: AnalyticsQueryParams;
}

export function TopLinksList({ queryParams }: TopLinksListProps) {
  const { data: items, isLoading, isError } = useGroupedAnalytics("top-links", queryParams);

  if (isLoading) {
    return (
      <div className="bg-card rounded-lg border p-4 shadow-sm">
        <h3 className="text-muted-foreground mb-3 text-sm font-medium">Top Links</h3>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-muted h-6 animate-pulse rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-card rounded-lg border p-4 shadow-sm">
        <h3 className="text-muted-foreground mb-3 text-sm font-medium">Top Links</h3>
        <p className="text-destructive text-sm">Failed to load top links.</p>
      </div>
    );
  }

  const links = items ?? [];

  return (
    <div className="bg-card rounded-lg border p-4 shadow-sm">
      <h3 className="text-muted-foreground mb-3 text-sm font-medium">Top Links</h3>
      {links.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">No data available.</p>
      ) : (
        <div className="space-y-2">
          {links.map((item, index) => (
            <div key={item.key} className="flex items-center gap-3">
              <span className="text-muted-foreground w-5 text-right text-xs">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-sm">{item.key}</span>
              <span className="shrink-0 text-sm font-medium tabular-nums">{item.clicks.toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
