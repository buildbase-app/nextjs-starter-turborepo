import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getTagById, updateTag, deleteTag, verifyTagOwnership } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/tags/[id] - Get tag details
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

    // Verify tag belongs to workspace
    const belongsToWorkspace = await verifyTagOwnership(id, workspaceId);
    if (!belongsToWorkspace) {
      return NextResponse.json({ success: false, message: "Tag not found" }, { status: 404 });
    }

    // Get tag using service
    const tag = await getTagById(id, workspaceId);

    if (!tag) {
      return NextResponse.json({ success: false, message: "Tag not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: tag,
    });
  } catch (error) {
    console.error("Error getting tag:", error);
    return NextResponse.json({ success: false, message: "Failed to get tag" }, { status: 500 });
  }
}

/**
 * PATCH /api/tags/[id] - Update tag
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

    // Verify tag belongs to workspace
    const belongsToWorkspace = await verifyTagOwnership(id, workspaceId);
    if (!belongsToWorkspace) {
      return NextResponse.json({ success: false, message: "Tag not found" }, { status: 404 });
    }

    const body = await request.json();
    const { name, color } = body;

    // Update tag using service
    const tag = await updateTag(
      id,
      {
        name,
        color,
      },
      workspaceId
    );

    return NextResponse.json({
      success: true,
      data: {
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        color: tag.color,
        createdAt: tag.createdAt.toISOString(),
        updatedAt: tag.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Error updating tag:", error);
    return NextResponse.json({ success: false, message: "Failed to update tag" }, { status: 500 });
  }
}

/**
 * DELETE /api/tags/[id] - Delete tag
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

    // Verify tag belongs to workspace
    const belongsToWorkspace = await verifyTagOwnership(id, workspaceId);
    if (!belongsToWorkspace) {
      return NextResponse.json({ success: false, message: "Tag not found" }, { status: 404 });
    }

    // Delete tag using service
    await deleteTag(id, workspaceId);

    return NextResponse.json({
      success: true,
      message: "Tag deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting tag:", error);
    return NextResponse.json({ success: false, message: "Failed to delete tag" }, { status: 500 });
  }
}

// GET: Allow all workspace members to view tags
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// PATCH: Allow admins and editors to update tags
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);

// DELETE: Allow admins and editors to delete tags
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
