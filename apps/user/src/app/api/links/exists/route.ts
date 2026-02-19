import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";

/**
 * GET /api/links/exists?domain=...&key=...
 * Check if a link with the given domain+key already exists
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const domain = searchParams.get("domain") || "mtiny.link";
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json({ success: false, message: "key parameter is required" }, { status: 400 });
    }

    const existing = await prisma.link.findUnique({
      where: { domain_key: { domain, key } },
      select: { id: true },
    });

    return NextResponse.json({ success: true, data: { exists: !!existing } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to check link existence";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
