import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { createLinkComment, listLinkComments } from "@cms/database";
import { z } from "zod";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const createCommentSchema = z.object({
  content: z.string().min(1).max(2000),
});

/**
 * GET /api/links/[id]/comments - List comments for a link
 */
async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const comments = await listLinkComments(id, authenticatedUser.workspaceId);

    return NextResponse.json({ success: true, data: comments });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list comments";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/links/[id]/comments - Create a comment on a link
 */
async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = createCommentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const comment = await createLinkComment({
      content: parsed.data.content,
      linkId: id,
      userId: authenticatedUser.userId,
      workspaceId: authenticatedUser.workspaceId,
    });

    return NextResponse.json({ success: true, data: comment }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create comment";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
