import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listLinks } from "@cms/database";

/**
 * POST /api/links/by-external-ids - Bulk lookup links by externalIds
 * Body: { externalIds: string[], tenantId?: string }
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const body = await request.json();
    const { externalIds, tenantId } = body;

    if (!Array.isArray(externalIds) || externalIds.length === 0) {
      return NextResponse.json({ success: false, message: "externalIds array is required" }, { status: 400 });
    }

    if (externalIds.length > 100) {
      return NextResponse.json({ success: false, message: "Maximum 100 externalIds per request" }, { status: 400 });
    }

    const result = await listLinks({
      workspaceId: authenticatedUser.workspaceId,
      externalIds,
      tenantId,
      limit: 100,
      page: 1,
    });

    return NextResponse.json({ success: true, data: result.docs });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to lookup links by externalIds";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
