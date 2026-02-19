import { prisma } from "../index";
import type { FraudEventFilters } from "./types";

export async function listFraudEvents(filters: FraudEventFilters, limit = 100) {
  const where: Record<string, unknown> = {
    workspaceId: filters.workspaceId,
  };
  if (filters.linkId) where.linkId = filters.linkId;
  if (filters.type) where.type = filters.type;
  if (filters.dateFrom || filters.dateTo) {
    const ts: Record<string, unknown> = {};
    if (filters.dateFrom) ts.gte = filters.dateFrom;
    if (filters.dateTo) ts.lte = filters.dateTo;
    where.timestamp = ts;
  }

  return prisma.fraudEvent.findMany({
    where,
    orderBy: { timestamp: "desc" },
    take: limit,
  });
}
