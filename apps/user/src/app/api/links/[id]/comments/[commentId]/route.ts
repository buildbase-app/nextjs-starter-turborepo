import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { deleteLinkComment } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string; commentId: string }>;
}

/**
 * DELETE /api/links/[id]/comments/[commentId] - Delete a comment
 */
async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { commentId } = await params;

    await deleteLinkComment(commentId, authenticatedUser.userId, authenticatedUser.workspaceId);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete comment";
    const status = message.includes("not found") ? 404 : message.includes("author") ? 403 : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
