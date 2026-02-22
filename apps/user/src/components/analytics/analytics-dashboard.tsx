"use client";

import { useMemo, useState } from "react";
import { ClickChart } from "./click-chart";
import { StatsGrid } from "./stats-grid";
import { GroupedList } from "./grouped-list";
import { DateRangePicker } from "./date-range-picker";
import type { AnalyticsQueryParams } from "@/hooks/use-analytics";

interface DateRange {
  from?: string;
  to?: string;
}

interface AnalyticsDashboardProps {
  workspaceId: string;
  linkId?: string;
}

function buildQueryParams(linkId: string | undefined, dateRange: DateRange): AnalyticsQueryParams {
  return {
    linkId: linkId || undefined,
    dateFrom: dateRange.from || undefined,
    dateTo: dateRange.to || undefined,
  };
}

export function AnalyticsDashboard({ linkId }: AnalyticsDashboardProps) {
  const [dateRange, setDateRange] = useState<DateRange>({});

  const queryParams = useMemo(
    () => buildQueryParams(linkId, dateRange),
    [linkId, dateRange]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Analytics</h2>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      <StatsGrid queryParams={queryParams} />
      <ClickChart queryParams={queryParams} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GroupedList title="Countries" type="countries" queryParams={queryParams} />
        <GroupedList title="Devices" type="devices" queryParams={queryParams} />
        <GroupedList title="Browsers" type="browsers" queryParams={queryParams} />
        <GroupedList title="Referrers" type="referrers" queryParams={queryParams} />
        <GroupedList title="Operating Systems" type="os" queryParams={queryParams} />
        <GroupedList title="Trigger" type="triggers" queryParams={queryParams} />
      </div>
    </div>
  );
}
