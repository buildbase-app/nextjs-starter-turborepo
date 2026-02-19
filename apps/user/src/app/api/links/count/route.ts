import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";

/**
 * GET /api/links/count - Get total link count for workspace
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const domain = searchParams.get("domain") || undefined;
    const archived = searchParams.get("archived");

    const where: Record<string, unknown> = { workspaceId: authenticatedUser.workspaceId };
    if (domain) where.domain = domain;
    if (archived !== null) where.archived = archived === "true";

    const count = await prisma.link.count({ where });

    return NextResponse.json({ success: true, data: { count } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to count links";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
