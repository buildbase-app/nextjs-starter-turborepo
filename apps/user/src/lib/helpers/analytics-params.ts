import type { ClickStatsFilters } from "@cms/database";

/**
 * Parse a date string safely, returning undefined if invalid.
 */
export function parseDate(value: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (isNaN(date.getTime())) return undefined;
  return date;
}

/**
 * Parse trigger filter, validating against allowed values.
 */
export function parseTrigger(value: string | null): "link" | "qr" | undefined {
  if (value === "link" || value === "qr") return value;
  return undefined;
}

/**
 * Build click stats filters from URL search params.
 */
export function buildClickStatsFilters(workspaceId: string, searchParams: URLSearchParams): ClickStatsFilters {
  return {
    workspaceId,
    linkId: searchParams.get("linkId") || undefined,
    dateFrom: parseDate(searchParams.get("dateFrom")),
    dateTo: parseDate(searchParams.get("dateTo")),
    country: searchParams.get("country") || undefined,
    city: searchParams.get("city") || undefined,
    region: searchParams.get("region") || undefined,
    device: searchParams.get("device") || undefined,
    browser: searchParams.get("browser") || undefined,
    os: searchParams.get("os") || undefined,
    referer: searchParams.get("referer") || undefined,
    refererUrl: searchParams.get("refererUrl") || undefined,
    trigger: parseTrigger(searchParams.get("trigger")),
  };
}
