/**
 * @cms/database - Composite Analytics Stats
 * Aggregates clicks, leads, and sales together for comprehensive analytics
 */

import { prisma } from "../index";
import type { ClickStatsFilters } from "../click-event/types";

export interface CompositeStatsFilters extends Omit<ClickStatsFilters, "workspaceId"> {
  workspaceId: string;
  linkIds?: string[];
}

export interface CompositeStats {
  clicks: number;
  leads: number;
  sales: number;
  saleAmount: number;
  conversionRate: number; // leads / clicks
  salesConversionRate: number; // sales / leads
}

export interface CompositeTimeseriesPoint {
  date: string;
  clicks: number;
  leads: number;
  sales: number;
  saleAmount: number;
}

/**
 * Build common where clause for all event types
 */
function buildCommonWhere(filters: CompositeStatsFilters): Record<string, unknown> {
  const where: Record<string, unknown> = {
    workspaceId: filters.workspaceId,
  };

  if (filters.linkId) {
    where.linkId = filters.linkId;
  } else if (filters.linkIds && filters.linkIds.length > 0) {
    where.linkId = { in: filters.linkIds };
  }

  if (filters.dateFrom || filters.dateTo) {
    const timestampFilter: Record<string, unknown> = {};
    if (filters.dateFrom) timestampFilter.gte = filters.dateFrom;
    if (filters.dateTo) timestampFilter.lte = filters.dateTo;
    where.timestamp = timestampFilter;
  }

  return where;
}

/**
 * Build where clause for click events (includes additional filters)
 */
function buildClickWhere(filters: CompositeStatsFilters): Record<string, unknown> {
  const where = buildCommonWhere(filters);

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
 * Build where clause for lead/sale events (uses createdAt instead of timestamp)
 */
function buildEventWhere(filters: CompositeStatsFilters): Record<string, unknown> {
  const where: Record<string, unknown> = {
    workspaceId: filters.workspaceId,
  };

  if (filters.linkId) {
    where.linkId = filters.linkId;
  } else if (filters.linkIds && filters.linkIds.length > 0) {
    where.linkId = { in: filters.linkIds };
  }

  if (filters.dateFrom || filters.dateTo) {
    const createdAtFilter: Record<string, unknown> = {};
    if (filters.dateFrom) createdAtFilter.gte = filters.dateFrom;
    if (filters.dateTo) createdAtFilter.lte = filters.dateTo;
    where.createdAt = createdAtFilter;
  }

  return where;
}

/**
 * Get composite stats (clicks, leads, sales, saleAmount) in a single batch query
 */
export async function getCompositeStats(filters: CompositeStatsFilters): Promise<CompositeStats> {
  const clickWhere = buildClickWhere(filters);
  const eventWhere = buildEventWhere(filters);

  // Execute all queries in parallel
  const [clicks, leads, sales, saleAmountResult] = await Promise.all([
    prisma.clickEvent.count({ where: clickWhere }),
    prisma.leadEvent.count({ where: eventWhere }),
    prisma.saleEvent.count({ where: eventWhere }),
    prisma.saleEvent.aggregate({
      where: eventWhere,
      _sum: {
        amount: true,
      },
    }),
  ]);

  const saleAmount = saleAmountResult._sum.amount ?? 0;
  const conversionRate = clicks > 0 ? (leads / clicks) * 100 : 0;
  const salesConversionRate = leads > 0 ? (sales / leads) * 100 : 0;

  return {
    clicks,
    leads,
    sales,
    saleAmount,
    conversionRate: Math.round(conversionRate * 100) / 100, // Round to 2 decimal places
    salesConversionRate: Math.round(salesConversionRate * 100) / 100,
  };
}

/**
 * Get composite timeseries data (clicks, leads, sales grouped by day)
 * Uses MongoDB aggregation for efficient server-side grouping
 */
export async function getCompositeTimeseries(filters: CompositeStatsFilters): Promise<CompositeTimeseriesPoint[]> {
  const clickWhere = buildClickWhere(filters);
  const eventWhere = buildEventWhere(filters);

  // Convert Prisma-style where to MongoDB match conditions for clicks
  const clickMatchStage: Record<string, unknown> = {};
  if (clickWhere.workspaceId) clickMatchStage.workspaceId = clickWhere.workspaceId;
  if (clickWhere.linkId) {
    if (typeof clickWhere.linkId === "object" && "in" in clickWhere.linkId) {
      clickMatchStage.linkId = { $in: clickWhere.linkId.in };
    } else {
      clickMatchStage.linkId = clickWhere.linkId;
    }
  }
  if (clickWhere.timestamp) {
    const timestampFilter: Record<string, unknown> = {};
    if ((clickWhere.timestamp as any).gte)
      timestampFilter.$gte = { $date: (clickWhere.timestamp as any).gte.toISOString() };
    if ((clickWhere.timestamp as any).lte)
      timestampFilter.$lte = { $date: (clickWhere.timestamp as any).lte.toISOString() };
    clickMatchStage.timestamp = timestampFilter;
  }

  // Convert Prisma-style where to MongoDB match conditions for events
  const eventMatchStage: Record<string, unknown> = {};
  if (eventWhere.workspaceId) eventMatchStage.workspaceId = eventWhere.workspaceId;
  if (eventWhere.linkId) {
    if (typeof eventWhere.linkId === "object" && "in" in eventWhere.linkId) {
      eventMatchStage.linkId = { $in: eventWhere.linkId.in };
    } else {
      eventMatchStage.linkId = eventWhere.linkId;
    }
  }
  if (eventWhere.createdAt) {
    const createdAtFilter: Record<string, unknown> = {};
    if ((eventWhere.createdAt as any).gte)
      createdAtFilter.$gte = { $date: (eventWhere.createdAt as any).gte.toISOString() };
    if ((eventWhere.createdAt as any).lte)
      createdAtFilter.$lte = { $date: (eventWhere.createdAt as any).lte.toISOString() };
    eventMatchStage.createdAt = createdAtFilter;
  }

  // Execute all aggregations in parallel
  const [clicksResult, leadsResult, salesResult] = await Promise.all([
    prisma.$runCommandRaw({
      aggregate: "click_events",
      pipeline: [
        { $match: clickMatchStage as Record<string, unknown> as import("@prisma/client").Prisma.InputJsonValue },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
            clicks: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ],
      cursor: {},
    }),
    prisma.$runCommandRaw({
      aggregate: "lead_events",
      pipeline: [
        { $match: eventMatchStage as Record<string, unknown> as import("@prisma/client").Prisma.InputJsonValue },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            leads: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ],
      cursor: {},
    }),
    prisma.$runCommandRaw({
      aggregate: "sale_events",
      pipeline: [
        { $match: eventMatchStage as Record<string, unknown> as import("@prisma/client").Prisma.InputJsonValue },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            sales: { $sum: 1 },
            saleAmount: { $sum: "$amount" },
          },
        },
        { $sort: { _id: 1 } },
      ],
      cursor: {},
    }),
  ]);

  // Extract data from results
  const clicksData = ((clicksResult as any)?.cursor?.firstBatch || []).map((doc: { _id: string; clicks: number }) => ({
    date: doc._id,
    clicks: doc.clicks,
  }));

  const leadsData = ((leadsResult as any)?.cursor?.firstBatch || []).map((doc: { _id: string; leads: number }) => ({
    date: doc._id,
    leads: doc.leads,
  }));

  const salesData = ((salesResult as any)?.cursor?.firstBatch || []).map(
    (doc: { _id: string; sales: number; saleAmount: number }) => ({
      date: doc._id,
      sales: doc.sales,
      saleAmount: doc.saleAmount || 0,
    })
  );

  // Merge all data by date
  const dateMap = new Map<string, CompositeTimeseriesPoint>();

  // Add clicks
  clicksData.forEach((point: { date: string; clicks: number }) => {
    dateMap.set(point.date, {
      date: point.date,
      clicks: point.clicks,
      leads: 0,
      sales: 0,
      saleAmount: 0,
    });
  });

  // Add leads
  leadsData.forEach((point: { date: string; leads: number }) => {
    const existing = dateMap.get(point.date);
    if (existing) {
      existing.leads = point.leads;
    } else {
      dateMap.set(point.date, {
        date: point.date,
        clicks: 0,
        leads: point.leads,
        sales: 0,
        saleAmount: 0,
      });
    }
  });

  // Add sales
  salesData.forEach((point: { date: string; sales: number; saleAmount: number }) => {
    const existing = dateMap.get(point.date);
    if (existing) {
      existing.sales = point.sales;
      existing.saleAmount = point.saleAmount;
    } else {
      dateMap.set(point.date, {
        date: point.date,
        clicks: 0,
        leads: 0,
        sales: point.sales,
        saleAmount: point.saleAmount,
      });
    }
  });

  // Convert to array and sort by date
  return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Get composite stats for multiple links (batch query)
 */
export async function getCompositeStatsForLinks(
  workspaceId: string,
  linkIds: string[],
  dateFrom?: Date,
  dateTo?: Date
): Promise<Record<string, CompositeStats>> {
  const results = await Promise.all(
    linkIds.map(async linkId => {
      const stats = await getCompositeStats({
        workspaceId,
        linkId,
        dateFrom,
        dateTo,
      });
      return { linkId, stats };
    })
  );

  const statsMap: Record<string, CompositeStats> = {};
  results.forEach(({ linkId, stats }) => {
    statsMap[linkId] = stats;
  });

  return statsMap;
}
