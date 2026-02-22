import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";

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

    const folder = await prisma.linkFolder.findFirst({
      where: { id, workspaceId: authenticatedUser.workspaceId },
    });
    if (!folder) {
      return NextResponse.json({ success: false, message: "Folder not found" }, { status: 404 });
    }

    const requests = await prisma.folderAccessRequest.findMany({
      where: { folderId: id },
      orderBy: { createdAt: "desc" },
    });

    const data = requests.map(r => ({
      id: r.id,
      folderId: r.folderId,
      userId: r.userId,
      status: r.status,
      respondedBy: r.respondedBy,
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list access requests";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    const folder = await prisma.linkFolder.findFirst({
      where: { id, workspaceId: authenticatedUser.workspaceId },
    });
    if (!folder) {
      return NextResponse.json({ success: false, message: "Folder not found" }, { status: 404 });
    }

    const data = await prisma.folderAccessRequest.create({
      data: {
        folderId: id,
        userId: authenticatedUser.userId,
        status: "pending",
      },
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create access request";
    const status = error instanceof Error && error.message.includes("Unique constraint") ? 409 : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const body = await request.json();
    const { requestId, status: newStatus } = body;

    if (!requestId || !["approved", "rejected"].includes(newStatus)) {
      return NextResponse.json({ success: false, message: "Invalid requestId or status" }, { status: 400 });
    }

    const accessRequest = await prisma.folderAccessRequest.findFirst({
      where: { id: requestId, folderId: id },
    });
    if (!accessRequest) {
      return NextResponse.json({ success: false, message: "Access request not found" }, { status: 404 });
    }

    const updated = await prisma.folderAccessRequest.update({
      where: { id: requestId },
      data: { status: newStatus, respondedBy: authenticatedUser.userId },
    });

    // If approved, add user as viewer
    if (newStatus === "approved") {
      await prisma.folderUser.upsert({
        where: { folderId_userId: { folderId: id, userId: accessRequest.userId } },
        create: { folderId: id, userId: accessRequest.userId, role: "viewer" },
        update: {},
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update access request";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);

export const POST = withPermissionCheck(handlePOST, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN]);
