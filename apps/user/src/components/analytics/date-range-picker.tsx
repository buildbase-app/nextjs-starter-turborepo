"use client";

interface DateRange {
  from?: string;
  to?: string;
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

interface PresetOption {
  label: string;
  days: number | null;
}

const PRESETS: PresetOption[] = [
  { label: "7d", days: 7 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
  { label: "All Time", days: null },
];

function formatDateForInput(date: Date): string {
  return date.toISOString().split("T")[0]!;
}

function computeDateRange(days: number | null): DateRange {
  if (days === null) {
    return {};
  }

  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - days);

  return {
    from: from.toISOString(),
    to: to.toISOString(),
  };
}

function isPresetActive(value: DateRange, days: number | null): boolean {
  if (days === null) {
    return !value.from && !value.to;
  }

  if (!value.from) return false;

  const fromDate = new Date(value.from);
  const expectedFrom = new Date();
  expectedFrom.setDate(expectedFrom.getDate() - days);

  // Compare dates by day (ignore time differences)
  return formatDateForInput(fromDate) === formatDateForInput(expectedFrom);
}

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const handlePresetClick = (days: number | null) => {
    onChange(computeDateRange(days));
  };

  const handleFromChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fromValue = e.target.value;
    onChange({
      ...value,
      from: fromValue ? new Date(fromValue).toISOString() : undefined,
    });
  };

  const handleToChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const toValue = e.target.value;
    onChange({
      ...value,
      to: toValue ? new Date(toValue).toISOString() : undefined,
    });
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1 rounded-lg border bg-background p-1">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handlePresetClick(preset.days)}
            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
              isPresetActive(value, preset.days)
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1">
        <input
          type="date"
          value={value.from ? formatDateForInput(new Date(value.from)) : ""}
          onChange={handleFromChange}
          className="rounded-md border bg-background px-2 py-1 text-sm"
          aria-label="Start date"
        />
        <span className="text-sm text-muted-foreground">to</span>
        <input
          type="date"
          value={value.to ? formatDateForInput(new Date(value.to)) : ""}
          onChange={handleToChange}
          className="rounded-md border bg-background px-2 py-1 text-sm"
          aria-label="End date"
        />
      </div>
    </div>
  );
}
