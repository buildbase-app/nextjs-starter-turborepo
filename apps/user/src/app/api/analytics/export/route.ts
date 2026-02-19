import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getClickExportData } from "@cms/database";
import type { ClickStatsFilters } from "@cms/database";

function parseDate(value: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (isNaN(date.getTime())) return undefined;
  return date;
}

function parseTrigger(value: string | null): "link" | "qr" | undefined {
  if (value === "link" || value === "qr") return value;
  return undefined;
}

function escapeCSVField(field: string): string {
  if (field.includes(",") || field.includes('"') || field.includes("\n")) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    const { searchParams } = new URL(request.url);

    const filters: ClickStatsFilters = {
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
      const line = headers.map(h => escapeCSVField(String((row as Record<string, unknown>)[h] ?? ""))).join(",");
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
