import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const body = await request.json();
    const { targetWorkspaceId } = body;

    if (!targetWorkspaceId) {
      return NextResponse.json({ success: false, message: "targetWorkspaceId is required" }, { status: 400 });
    }

    // Verify domain belongs to current workspace
    const domain = await prisma.domain.findFirst({
      where: { id, workspaceId: authenticatedUser.workspaceId },
    });

    if (!domain) {
      return NextResponse.json({ success: false, message: "Domain not found" }, { status: 404 });
    }

    // Verify target workspace exists
    const targetWorkspace = await prisma.workspace.findUnique({
      where: { id: targetWorkspaceId },
    });

    if (!targetWorkspace) {
      return NextResponse.json({ success: false, message: "Target workspace not found" }, { status: 404 });
    }

    // Transfer domain and all its links
    await prisma.$transaction([
      prisma.domain.update({
        where: { id },
        data: { workspaceId: targetWorkspaceId },
      }),
      prisma.link.updateMany({
        where: { domain: domain.slug, workspaceId: authenticatedUser.workspaceId },
        data: { workspaceId: targetWorkspaceId },
      }),
    ]);

    return NextResponse.json({ success: true, message: "Domain transferred successfully" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to transfer domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);
