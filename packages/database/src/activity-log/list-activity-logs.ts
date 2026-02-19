import { prisma } from "../index";
import type { ActivityLogFilters } from "./types";

export async function listActivityLogs(filters: ActivityLogFilters, limit = 50, page = 1) {
  const where: Record<string, unknown> = {
    workspaceId: filters.workspaceId,
  };
  if (filters.userId) where.userId = filters.userId;
  if (filters.action) where.action = filters.action;
  if (filters.entityType) where.entityType = filters.entityType;
  if (filters.dateFrom || filters.dateTo) {
    const ts: Record<string, unknown> = {};
    if (filters.dateFrom) ts.gte = filters.dateFrom;
    if (filters.dateTo) ts.lte = filters.dateTo;
    where.timestamp = ts;
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { timestamp: "desc" },
      skip,
      take: limit,
    }),
    prisma.activityLog.count({ where }),
  ]);

  return { logs, total, page, limit };
}
