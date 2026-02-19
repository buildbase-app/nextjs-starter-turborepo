"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, Filter } from "lucide-react";
import type { AnalyticsQueryParams } from "@/hooks/use-analytics";
import { DateRangePicker } from "./date-range-picker";

interface DateRange {
  from?: string;
  to?: string;
}

interface AnalyticsFiltersProps {
  value: AnalyticsQueryParams;
  onChange: (params: AnalyticsQueryParams) => void;
}

const TRIGGER_OPTIONS = [
  { label: "All", value: undefined },
  { label: "Link", value: "link" as const },
  { label: "QR", value: "qr" as const },
];

export function AnalyticsFilters({ value, onChange }: AnalyticsFiltersProps) {
  const [dateRange, setDateRange] = useState<DateRange>({
    from: value.dateFrom,
    to: value.dateTo,
  });

  const handleDateChange = useCallback(
    (range: DateRange) => {
      setDateRange(range);
      onChange({
        ...value,
        dateFrom: range.from,
        dateTo: range.to,
      });
    },
    [value, onChange]
  );

  const handleTriggerChange = useCallback(
    (trigger: "link" | "qr" | undefined) => {
      onChange({ ...value, trigger });
    },
    [value, onChange]
  );

  const handleCountryChange = useCallback(
    (country: string) => {
      onChange({ ...value, country: country || undefined });
    },
    [value, onChange]
  );

  const handleDeviceChange = useCallback(
    (device: string) => {
      onChange({ ...value, device: device || undefined });
    },
    [value, onChange]
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <DateRangePicker value={dateRange} onChange={handleDateChange} />

      {/* Trigger filter */}
      <div className="flex items-center gap-1 rounded-lg border bg-white p-1">
        {TRIGGER_OPTIONS.map(option => (
          <button
            key={option.label}
            type="button"
            onClick={() => handleTriggerChange(option.value)}
            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
              value.trigger === option.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Country filter */}
      <input
        type="text"
        placeholder="Country..."
        value={value.country ?? ""}
        onChange={e => handleCountryChange(e.target.value)}
        className="h-9 w-28 rounded-lg border border-gray-200 bg-white px-3 text-sm focus:border-gray-300 focus:outline-none"
      />

      {/* Device filter */}
      <select
        value={value.device ?? ""}
        onChange={e => handleDeviceChange(e.target.value)}
        className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm focus:border-gray-300 focus:outline-none"
      >
        <option value="">All devices</option>
        <option value="desktop">Desktop</option>
        <option value="mobile">Mobile</option>
        <option value="tablet">Tablet</option>
      </select>
    </div>
  );
}
