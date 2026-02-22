"use client";

import { useState, useMemo, useCallback } from "react";
import { Download } from "lucide-react";
import { StatsGrid, ClickChart, GroupedList, TopLinksList, AnalyticsFilters } from "@/components/analytics";
import type { AnalyticsQueryParams } from "@/hooks/use-analytics";

export default function AnalyticsPage() {
  const [filters, setFilters] = useState<AnalyticsQueryParams>({});

  const queryParams = useMemo(
    () => ({
      ...filters,
    }),
    [filters]
  );

  const handleFiltersChange = useCallback((newFilters: AnalyticsQueryParams) => {
    setFilters(newFilters);
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Track clicks, visitors, and engagement across all your links.</p>
        </div>
      </div>

      {/* Filters */}
      <AnalyticsFilters value={filters} onChange={handleFiltersChange} />

      {/* Stats */}
      <StatsGrid queryParams={queryParams} />

      {/* Click chart */}
      <ClickChart queryParams={queryParams} />

      {/* Top Links */}
      <TopLinksList queryParams={queryParams} />

      {/* Grouped analytics */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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
