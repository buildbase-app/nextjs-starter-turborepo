import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkTagById, updateLinkTag, deleteLinkTag } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/link-tags/[id] - Get link tag details
 */
async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    // Get link tag using service
    const tag = await getLinkTagById(id, workspaceId);

    if (!tag) {
      return NextResponse.json({ success: false, message: "Link tag not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: tag,
    });
  } catch (error) {
    console.error("Error getting link tag:", error);
    return NextResponse.json({ success: false, message: "Failed to get link tag" }, { status: 500 });
  }
}

/**
 * PATCH /api/link-tags/[id] - Update link tag
 */
async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    // Verify tag exists and belongs to workspace
    const existingTag = await getLinkTagById(id, workspaceId);
    if (!existingTag) {
      return NextResponse.json({ success: false, message: "Link tag not found" }, { status: 404 });
    }

    const body = await request.json();
    const { name, color } = body;

    // Update link tag using service
    const tag = await updateLinkTag(id, workspaceId, { name, color });

    return NextResponse.json({
      success: true,
      data: tag,
    });
  } catch (error) {
    console.error("Error updating link tag:", error);
    return NextResponse.json({ success: false, message: "Failed to update link tag" }, { status: 500 });
  }
}

/**
 * DELETE /api/link-tags/[id] - Delete link tag
 */
async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    // Verify tag exists and belongs to workspace
    const existingTag = await getLinkTagById(id, workspaceId);
    if (!existingTag) {
      return NextResponse.json({ success: false, message: "Link tag not found" }, { status: 404 });
    }

    // Delete link tag using service
    await deleteLinkTag(id, workspaceId);

    return NextResponse.json({
      success: true,
      message: "Link tag deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting link tag:", error);
    return NextResponse.json({ success: false, message: "Failed to delete link tag" }, { status: 500 });
  }
}

// GET: Allow all workspace members to view link tags
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// PATCH: Allow admins and editors to update link tags
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);

// DELETE: Allow admins and editors to delete link tags
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
