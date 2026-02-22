"use client";

import { useGroupedAnalytics, type AnalyticsQueryParams } from "@/hooks/use-analytics";
import type { AnalyticsType, IGroupedClickStat } from "@/services/shortlink";

interface GroupedListProps {
  title: string;
  type: AnalyticsType;
  queryParams: AnalyticsQueryParams;
}

function getTotalClicks(items: IGroupedClickStat[]): number {
  return items.reduce((sum, item) => sum + item.clicks, 0);
}

function ListItem({ item, total }: { item: IGroupedClickStat; total: number }) {
  const percentage = total > 0 ? (item.clicks / total) * 100 : 0;
  const label = item.key || "(unknown)";

  return (
    <div className="group flex items-center gap-3 py-1.5">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <span className="truncate text-sm" title={label}>
            {label}
          </span>
          <span className="ml-2 shrink-0 text-xs text-muted-foreground tabular-nums">
            {item.clicks.toLocaleString()} ({percentage.toFixed(1)}%)
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-primary/60 transition-all duration-300"
            style={{ width: `${Math.max(percentage, 0.5)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function GroupedList({ title, type, queryParams }: GroupedListProps) {
  const { data: items, isLoading, isError } = useGroupedAnalytics(type, queryParams);

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-card p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">{title}</h3>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-1.5 animate-pulse rounded-full bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border bg-card p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">{title}</h3>
        <p className="text-sm text-destructive">Failed to load data.</p>
      </div>
    );
  }

  const list = items ?? [];
  const total = getTotalClicks(list);

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-medium text-muted-foreground">{title}</h3>
      {list.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">No data available.</p>
      ) : (
        <div className="space-y-0.5">
          {list.map((item) => (
            <ListItem key={item.key} item={item} total={total} />
          ))}
        </div>
      )}
    </div>
  );
}
