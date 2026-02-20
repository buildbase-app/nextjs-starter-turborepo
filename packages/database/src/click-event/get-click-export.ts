/**
 * @cms/database - Get Click Export Data
 */

import { prisma } from "../index";
import type { ClickStatsFilters, AnalyticsExportRow } from "./types";

const MAX_EXPORT_ROWS = 10000;

/**
 * Get raw click event data for CSV export
 */
export async function getClickExportData(filters: ClickStatsFilters): Promise<AnalyticsExportRow[]> {
  const where: Record<string, unknown> = {
    workspaceId: filters.workspaceId,
  };

  if (filters.linkId) where.linkId = filters.linkId;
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

  const events = await prisma.clickEvent.findMany({
    where,
    select: {
      timestamp: true,
      linkId: true,
      clickId: true,
      country: true,
      region: true,
      city: true,
      device: true,
      browser: true,
      browserVersion: true,
      os: true,
      osVersion: true,
      deviceVendor: true,
      deviceModel: true,
      referer: true,
      refererUrl: true,
      trigger: true,
      variantUrl: true,
      vercelRegion: true,
    },
    orderBy: { timestamp: "desc" },
    take: MAX_EXPORT_ROWS,
  });

  return events.map(event => ({
    timestamp: event.timestamp.toISOString(),
    linkId: event.linkId,
    clickId: event.clickId ?? "",
    country: event.country,
    region: event.region,
    city: event.city,
    device: event.device,
    browser: event.browser,
    browserVersion: event.browserVersion ?? "",
    os: event.os,
    osVersion: event.osVersion ?? "",
    deviceVendor: event.deviceVendor ?? "",
    deviceModel: event.deviceModel ?? "",
    referer: event.referer,
    refererUrl: event.refererUrl,
    trigger: event.trigger,
    variantUrl: event.variantUrl ?? null,
    vercelRegion: event.vercelRegion ?? "",
  }));
}
