import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listLinksForExport } from "@cms/database";

function escapeCSVField(field: string): string {
  const str = String(field);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);

    const rows = await listLinksForExport({
      workspaceId: authenticatedUser.workspaceId,
      folderId: searchParams.get("folderId") || undefined,
      search: searchParams.get("search") || undefined,
      archived:
        searchParams.get("archived") === "true" ? true : searchParams.get("archived") === "false" ? false : undefined,
      domain: searchParams.get("domain") || undefined,
    });

    const headers = [
      "domain",
      "key",
      "shortLink",
      "url",
      "title",
      "description",
      "utmSource",
      "utmMedium",
      "utmCampaign",
      "utmTerm",
      "utmContent",
      "archived",
      "expiresAt",
      "proxy",
      "publicStats",
      "rewrite",
      "doIndex",
      "clicks",
      "lastClicked",
      "createdAt",
      "updatedAt",
    ];

    const csvLines = [headers.join(",")];
    for (const row of rows) {
      const line = headers.map(h => escapeCSVField(String(row[h] ?? ""))).join(",");
      csvLines.push(line);
    }

    const csv = csvLines.join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="links-export.csv"',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to export links";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
