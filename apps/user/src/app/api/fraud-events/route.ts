import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listFraudEvents } from "@cms/database";

/**
 * GET /api/fraud-events - List fraud events for workspace
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const linkId = searchParams.get("linkId") || undefined;
    const type = searchParams.get("type") || undefined;
    const dateFrom = searchParams.get("dateFrom") ? new Date(searchParams.get("dateFrom")!) : undefined;
    const dateTo = searchParams.get("dateTo") ? new Date(searchParams.get("dateTo")!) : undefined;
    const limit = parseInt(searchParams.get("limit") || "100", 10);

    const events = await listFraudEvents(
      {
        workspaceId: authenticatedUser.workspaceId,
        linkId,
        type,
        dateFrom,
        dateTo,
      },
      limit
    );

    return NextResponse.json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error("Error listing fraud events:", error);
    const message = error instanceof Error ? error.message : "Failed to list fraud events";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
