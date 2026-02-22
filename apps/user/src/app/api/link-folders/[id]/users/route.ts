import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listFolderUsers, addFolderUser, removeFolderUser } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const data = await listFolderUsers(id, authenticatedUser.workspaceId);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list folder users";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const body = await request.json();
    const { userId, role } = body;

    if (!userId || !role || !["owner", "editor", "viewer"].includes(role)) {
      return NextResponse.json({ success: false, message: "Invalid userId or role" }, { status: 400 });
    }

    const data = await addFolderUser(id, userId, role, authenticatedUser.workspaceId);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to add folder user";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ success: false, message: "userId is required" }, { status: 400 });
    }

    await removeFolderUser(id, userId, authenticatedUser.workspaceId);
    return NextResponse.json({ success: true, message: "User removed from folder" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to remove folder user";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);

export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
