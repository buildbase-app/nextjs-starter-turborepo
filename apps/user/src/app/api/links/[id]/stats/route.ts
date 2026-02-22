import { NextRequest, NextResponse } from "next/server";
import { getLinkByIdPublic, getClickCount, getClicksByGroup, getClickTimeseries } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/links/[id]/stats - Public analytics for a link
 *
 * No authentication required. Only returns data if the link has publicStats=true.
 * Returns click count, timeseries, top countries, devices, and referrers.
 */
export async function GET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const { id } = await params;

    // Fetch link — returns null if publicStats is not enabled
    const link = await getLinkByIdPublic(id);
    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found or stats are not public" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    const filters = {
      workspaceId: link.workspaceId,
      linkId: id,
      dateFrom: dateFrom ? new Date(dateFrom) : undefined,
      dateTo: dateTo ? new Date(dateTo) : undefined,
    };

    // Fetch all analytics in parallel
    const [count, timeseries, countries, devices, referrers] = await Promise.all([
      getClickCount(filters),
      getClickTimeseries(filters),
      getClicksByGroup(filters, "country"),
      getClicksByGroup(filters, "device"),
      getClicksByGroup(filters, "referer"),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        link: {
          shortLink: link.shortLink,
          url: link.url,
          title: link.title,
          description: link.description,
          createdAt: link.createdAt,
        },
        totalClicks: count,
        timeseries,
        countries,
        devices,
        referrers,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get stats";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
