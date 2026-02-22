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
  if (filters.city) where.city = filters.city;
  if (filters.region) where.region = filters.region;
  if (filters.device) where.device = filters.device;
  if (filters.browser) where.browser = filters.browser;
  if (filters.os) where.os = filters.os;
  if (filters.referer) where.referer = filters.referer;
  if (filters.refererUrl) where.refererUrl = filters.refererUrl;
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
  groupBy:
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
 * Uses MongoDB aggregation pipeline for efficient server-side grouping
 */
export async function getClickTimeseries(filters: ClickStatsFilters): Promise<TimeseriesPoint[]> {
  const where = buildWhereClause(filters);

  // Convert Prisma-style where to MongoDB match conditions
  const matchStage: Record<string, unknown> = {};
  if (where.workspaceId) matchStage.workspaceId = where.workspaceId;
  if (where.linkId) matchStage.linkId = where.linkId;
  if (where.country) matchStage.country = where.country;
  if (where.city) matchStage.city = where.city;
  if (where.region) matchStage.region = where.region;
  if (where.device) matchStage.device = where.device;
  if (where.browser) matchStage.browser = where.browser;
  if (where.os) matchStage.os = where.os;
  if (where.referer) matchStage.referer = where.referer;
  if (where.refererUrl) matchStage.refererUrl = where.refererUrl;
  if (where.trigger) matchStage.trigger = where.trigger;
  if (where.variantUrl) matchStage.variantUrl = where.variantUrl;
  if (where.timestamp) {
    const timestampFilter: Record<string, unknown> = {};
    if ((where.timestamp as any).gte) timestampFilter.$gte = { $date: (where.timestamp as any).gte.toISOString() };
    if ((where.timestamp as any).lte) timestampFilter.$lte = { $date: (where.timestamp as any).lte.toISOString() };
    matchStage.timestamp = timestampFilter;
  }

  const result = await prisma.$runCommandRaw({
    aggregate: "click_events",
    pipeline: [
      { $match: matchStage as Record<string, unknown> as import("@prisma/client").Prisma.InputJsonValue },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
          clicks: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ],
    cursor: {},
  });

  const cursor = (result as any)?.cursor;
  const batch = cursor?.firstBatch || [];

  return batch.map((doc: { _id: string; clicks: number }) => ({
    date: doc._id,
    clicks: doc.clicks,
  }));
}
