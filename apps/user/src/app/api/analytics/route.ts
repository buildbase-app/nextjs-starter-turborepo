import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getClickCount, getClicksByGroup, getClickTimeseries } from "@cms/database";
import type { ClickStatsFilters } from "@cms/database";

type AnalyticsType =
  | "count"
  | "timeseries"
  | "countries"
  | "cities"
  | "regions"
  | "devices"
  | "browsers"
  | "referrers"
  | "referer_urls"
  | "os"
  | "triggers"
  | "top-links"
  | "variants";

const VALID_TYPES = new Set<AnalyticsType>([
  "count",
  "timeseries",
  "countries",
  "cities",
  "regions",
  "devices",
  "browsers",
  "referrers",
  "referer_urls",
  "os",
  "triggers",
  "top-links",
  "variants",
]);

/**
 * Parse a date string safely, returning undefined if invalid
 */
function parseDate(value: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (isNaN(date.getTime())) return undefined;
  return date;
}

/**
 * Parse trigger filter, validating against allowed values
 */
function parseTrigger(value: string | null): "link" | "qr" | undefined {
  if (value === "link" || value === "qr") return value;
  return undefined;
}

/**
 * Build click stats filters from URL search params
 */
function buildFilters(workspaceId: string, searchParams: URLSearchParams): ClickStatsFilters {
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

/**
 * Map analytics type to groupBy field for getClicksByGroup
 */
const GROUP_BY_MAP: Record<
  string,
  | "country"
  | "city"
  | "region"
  | "device"
  | "browser"
  | "os"
  | "referer"
  | "refererUrl"
  | "trigger"
  | "linkId"
  | "variantUrl"
> = {
  countries: "country",
  cities: "city",
  regions: "region",
  devices: "device",
  browsers: "browser",
  referrers: "referer",
  referer_urls: "refererUrl",
  os: "os",
  triggers: "trigger",
  "top-links": "linkId",
  variants: "variantUrl",
};

/**
 * GET /api/analytics - Get analytics data
 *
 * Query params:
 * - type: "count" | "timeseries" | "countries" | "devices" | "browsers" | "referrers" | "os" | "triggers" | "top-links"
 * - linkId: optional, filter by specific link
 * - dateFrom: optional, ISO date string
 * - dateTo: optional, ISO date string
 * - country, device, browser, os, referer, trigger: optional dimension filters
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    const { searchParams } = new URL(request.url);

    const type = (searchParams.get("type") || "count") as string;

    if (!VALID_TYPES.has(type as AnalyticsType)) {
      return NextResponse.json({ success: false, message: "Invalid analytics type" }, { status: 400 });
    }

    const filters = buildFilters(workspaceId, searchParams);
    let data: unknown;

    if (type === "count") {
      data = await getClickCount(filters);
    } else if (type === "timeseries") {
      data = await getClickTimeseries(filters);
    } else {
      const groupBy = GROUP_BY_MAP[type];
      if (!groupBy) {
        return NextResponse.json({ success: false, message: "Invalid analytics type" }, { status: 400 });
      }
      data = await getClicksByGroup(filters, groupBy);
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get analytics";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
