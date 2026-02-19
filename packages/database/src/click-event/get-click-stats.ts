/**
 * @cms/database - Get Click Stats
 */

import { prisma } from "../index";
import type { ClickStatsFilters, GroupedClickStat, TimeseriesPoint } from "./types";

const MAX_GROUP_RESULTS = 20;

/**
 * Build the where clause from click stats filters
 */
function buildWhereClause(filters: ClickStatsFilters): Record<string, unknown> {
  const where: Record<string, unknown> = {
    workspaceId: filters.workspaceId,
  };

  if (filters.linkId) {
    where.linkId = filters.linkId;
  }

  if (filters.dateFrom || filters.dateTo) {
    const timestampFilter: Record<string, unknown> = {};
    if (filters.dateFrom) timestampFilter.gte = filters.dateFrom;
    if (filters.dateTo) timestampFilter.lte = filters.dateTo;
    where.timestamp = timestampFilter;
  }

  if (filters.country) where.country = filters.country;
  if (filters.device) where.device = filters.device;
  if (filters.browser) where.browser = filters.browser;
  if (filters.os) where.os = filters.os;
  if (filters.referer) where.referer = filters.referer;
  if (filters.trigger) where.trigger = filters.trigger;
  if (filters.variantUrl) where.variantUrl = filters.variantUrl;

  return where;
}

/**
 * Get total click count matching filters
 */
export async function getClickCount(filters: ClickStatsFilters): Promise<number> {
  const where = buildWhereClause(filters);
  return prisma.clickEvent.count({ where });
}

/**
 * Get clicks grouped by a specific field
 */
export async function getClicksByGroup(
  filters: ClickStatsFilters,
  groupBy: "country" | "device" | "browser" | "os" | "referer" | "trigger" | "linkId" | "variantUrl"
): Promise<GroupedClickStat[]> {
  const where = buildWhereClause(filters);

  const results = await prisma.clickEvent.groupBy({
    by: [groupBy],
    where,
    _count: {
      id: true,
    },
    orderBy: {
      _count: {
        id: "desc",
      },
    },
    take: MAX_GROUP_RESULTS,
  });

  return results.map(result => ({
    key: String(result[groupBy]),
    clicks: result._count.id,
  }));
}

/**
 * Get click timeseries data grouped by day
 * Uses findMany + in-memory grouping for MongoDB compatibility
 */
export async function getClickTimeseries(filters: ClickStatsFilters): Promise<TimeseriesPoint[]> {
  const where = buildWhereClause(filters);

  const events = await prisma.clickEvent.findMany({
    where,
    select: {
      timestamp: true,
    },
    orderBy: {
      timestamp: "asc",
    },
  });

  // Group by date string (YYYY-MM-DD)
  const dateMap = new Map<string, number>();

  for (const event of events) {
    const dateKey = event.timestamp.toISOString().split("T")[0]!;
    const current = dateMap.get(dateKey) || 0;
    dateMap.set(dateKey, current + 1);
  }

  // Convert map to sorted array
  const timeseries: TimeseriesPoint[] = [];
  for (const [date, clicks] of dateMap) {
    timeseries.push({ date, clicks });
  }

  return timeseries.sort((a, b) => a.date.localeCompare(b.date));
}
