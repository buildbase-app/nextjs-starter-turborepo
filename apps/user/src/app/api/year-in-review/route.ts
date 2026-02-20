import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getClickCount, getClicksByGroup } from "@cms/database";

/**
 * GET /api/year-in-review?year=... - Get or generate year-in-review stats
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()), 10);
    const { workspaceId } = authenticatedUser;

    // Check for existing review
    const existing = await prisma.yearInReview.findUnique({
      where: { workspaceId_year: { workspaceId, year } },
    });

    if (existing) {
      return NextResponse.json({ success: true, data: existing });
    }

    // Generate on the fly
    const dateFrom = new Date(`${year}-01-01T00:00:00Z`);
    const dateTo = new Date(`${year}-12-31T23:59:59Z`);
    const filters = { workspaceId, dateFrom, dateTo };

    const [totalClicks, totalLinks, topCountries, topReferrers, topDevices, topBrowsers] = await Promise.all([
      getClickCount(filters),
      prisma.link.count({ where: { workspaceId, createdAt: { gte: dateFrom, lte: dateTo } } }),
      getClicksByGroup(filters, "country"),
      getClicksByGroup(filters, "referer"),
      getClicksByGroup(filters, "device"),
      getClicksByGroup(filters, "browser"),
    ]);

    // Get top links by clicks
    const topLinks = await prisma.link.findMany({
      where: { workspaceId },
      orderBy: { clicks: "desc" },
      take: 10,
      select: { id: true, key: true, url: true, clicks: true, domain: true },
    });

    // Get lead/sale totals and total sale amount
    const [totalLeads, totalSales, saleAmountAgg] = await Promise.all([
      prisma.leadEvent.count({ where: { workspaceId, createdAt: { gte: dateFrom, lte: dateTo } } }),
      prisma.saleEvent.count({ where: { workspaceId, createdAt: { gte: dateFrom, lte: dateTo } } }),
      prisma.saleEvent.aggregate({
        where: { workspaceId, createdAt: { gte: dateFrom, lte: dateTo } },
        _sum: { amount: true },
      }),
    ]);

    const totalSaleAmount = saleAmountAgg._sum.amount ?? 0;

    const review = await prisma.yearInReview.create({
      data: {
        workspaceId,
        year,
        totalClicks,
        totalLinks,
        totalLeads,
        totalSales,
        totalSaleAmount,
        topLinks: topLinks.map(l => ({ linkId: l.id, clicks: l.clicks, url: l.url, key: l.key })),
        topCountries: topCountries.map(s => ({ name: s.key, count: s.clicks })).slice(0, 10),
        topReferrers: topReferrers.map(s => ({ name: s.key, count: s.clicks })).slice(0, 10),
        topDevices: topDevices.map(s => ({ name: s.key, count: s.clicks })).slice(0, 10),
        topBrowsers: topBrowsers.map(s => ({ name: s.key, count: s.clicks })).slice(0, 10),
      },
    });

    return NextResponse.json({ success: true, data: review });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get year in review";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
