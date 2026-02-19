import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkFolderById, updateLinkFolder, deleteLinkFolder } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/link-folders/[id] - Get link folder details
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

    // Get link folder using service
    const folder = await getLinkFolderById(id, workspaceId);

    if (!folder) {
      return NextResponse.json({ success: false, message: "Link folder not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: folder,
    });
  } catch (error) {
    console.error("Error getting link folder:", error);
    return NextResponse.json({ success: false, message: "Failed to get link folder" }, { status: 500 });
  }
}

/**
 * PATCH /api/link-folders/[id] - Update link folder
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

    // Verify folder exists and belongs to workspace
    const existingFolder = await getLinkFolderById(id, workspaceId);
    if (!existingFolder) {
      return NextResponse.json({ success: false, message: "Link folder not found" }, { status: 404 });
    }

    const body = await request.json();
    const { name, description } = body;

    // Update link folder using service
    const folder = await updateLinkFolder(id, { name, description }, workspaceId);

    return NextResponse.json({
      success: true,
      data: folder,
    });
  } catch (error) {
    console.error("Error updating link folder:", error);
    return NextResponse.json({ success: false, message: "Failed to update link folder" }, { status: 500 });
  }
}

/**
 * DELETE /api/link-folders/[id] - Delete link folder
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

    // Verify folder exists and belongs to workspace
    const existingFolder = await getLinkFolderById(id, workspaceId);
    if (!existingFolder) {
      return NextResponse.json({ success: false, message: "Link folder not found" }, { status: 404 });
    }

    // Delete link folder using service
    await deleteLinkFolder(id, workspaceId);

    return NextResponse.json({
      success: true,
      message: "Link folder deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting link folder:", error);
    return NextResponse.json({ success: false, message: "Failed to delete link folder" }, { status: 500 });
  }
}

// GET: Allow all workspace members to view link folders
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// PATCH: Allow admins and editors to update link folders
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);

// DELETE: Allow admins and editors to delete link folders
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
