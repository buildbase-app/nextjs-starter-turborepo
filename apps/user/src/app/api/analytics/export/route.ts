import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getClickExportData } from "@cms/database";
import { escapeCSVField } from "@cms/shortlink";
import { buildClickStatsFilters } from "@/lib/helpers/analytics-params";

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    const { searchParams } = new URL(request.url);

    const filters = buildClickStatsFilters(workspaceId, searchParams);

    const rows = await getClickExportData(filters);

    const headers = [
      "timestamp",
      "linkId",
      "clickId",
      "country",
      "region",
      "city",
      "device",
      "browser",
      "browserVersion",
      "os",
      "osVersion",
      "deviceVendor",
      "deviceModel",
      "referer",
      "refererUrl",
      "trigger",
      "variantUrl",
      "vercelRegion",
    ];
    const csvLines = [headers.join(",")];

    for (const row of rows) {
      const line = headers
        .map(h => {
          const value = (row as unknown as Record<string, string | null>)[h];
          return escapeCSVField(value != null ? String(value) : "");
        })
        .join(",");
      csvLines.push(line);
    }

    const csv = csvLines.join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="analytics-export.csv"',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to export analytics";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
