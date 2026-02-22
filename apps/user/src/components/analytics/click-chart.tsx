"use client";

import { useTimeseries, type AnalyticsQueryParams } from "@/hooks/use-analytics";
import type { ITimeseriesPoint } from "@/services/shortlink";

interface ClickChartProps {
  queryParams: AnalyticsQueryParams;
}

function getMaxClicks(points: ITimeseriesPoint[]): number {
  if (points.length === 0) return 0;
  return Math.max(...points.map((p) => p.clicks));
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function BarRow({ point, maxClicks }: { point: ITimeseriesPoint; maxClicks: number }) {
  const percentage = maxClicks > 0 ? (point.clicks / maxClicks) * 100 : 0;

  return (
    <div className="flex items-center gap-3 py-1">
      <span className="w-20 shrink-0 text-xs text-muted-foreground">
        {formatDate(point.date)}
      </span>
      <div className="flex-1 min-w-0">
        <div className="h-6 rounded bg-muted overflow-hidden">
          <div
            className="h-full rounded bg-primary transition-all duration-300"
            style={{ width: `${Math.max(percentage, 1)}%` }}
          />
        </div>
      </div>
      <span className="w-14 shrink-0 text-right text-sm font-medium tabular-nums">
        {point.clicks.toLocaleString()}
      </span>
    </div>
  );
}

export function ClickChart({ queryParams }: ClickChartProps) {
  const { data: timeseries, isLoading, isError } = useTimeseries(queryParams);

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-card p-4 shadow-sm">
        <h3 className="mb-4 text-sm font-medium text-muted-foreground">Clicks Over Time</h3>
        <div className="space-y-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse rounded bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border bg-card p-4 shadow-sm">
        <h3 className="mb-4 text-sm font-medium text-muted-foreground">Clicks Over Time</h3>
        <p className="text-sm text-destructive">Failed to load timeseries data.</p>
      </div>
    );
  }

  const points = timeseries ?? [];
  const maxClicks = getMaxClicks(points);

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <h3 className="mb-4 text-sm font-medium text-muted-foreground">Clicks Over Time</h3>
      {points.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No click data available for this period.</p>
      ) : (
        <div className="space-y-0.5">
          {points.map((point) => (
            <BarRow key={point.date} point={point} maxClicks={maxClicks} />
          ))}
        </div>
      )}
    </div>
  );
}
