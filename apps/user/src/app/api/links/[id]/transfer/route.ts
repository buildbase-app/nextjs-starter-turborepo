import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { transferLink } from "@cms/database";
import { invalidateLinkCache } from "@/lib/cache/link-cache";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/links/[id]/transfer - Transfer a link to another workspace
 *
 * Body: { newWorkspaceId: string }
 */
async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const body = await request.json();
    const { newWorkspaceId } = body;

    if (!newWorkspaceId) {
      return NextResponse.json({ success: false, message: "newWorkspaceId is required" }, { status: 400 });
    }

    if (newWorkspaceId === authenticatedUser.workspaceId) {
      return NextResponse.json(
        { success: false, message: "Cannot transfer link to the same workspace" },
        { status: 400 }
      );
    }

    // Transfer the link
    const updatedLink = await transferLink({
      linkId: id,
      currentWorkspaceId: authenticatedUser.workspaceId,
      newWorkspaceId,
    });

    // Invalidate cache for the link
    invalidateLinkCache(updatedLink.domain, updatedLink.key).catch(() => {});

    return NextResponse.json({
      success: true,
      data: updatedLink,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to transfer link";
    const status = error instanceof Error && error.message.includes("not found") ? 404 : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

// POST: Allow admins and editors to transfer links
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
