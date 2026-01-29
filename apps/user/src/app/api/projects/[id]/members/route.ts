import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/projects/:id/members
 * List all members of a project
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    const members = await prisma.projectMember.findMany({
      where: { projectId, removedAt: null },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: members,
    });
  } catch (error) {
    console.error("[Members API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch members" }, { status: 500 });
  }
}

/**
 * POST /api/projects/:id/members
 * Add a member to the project
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;
    const body = await request.json();
    const { email, role = "member" } = body;

    if (!email) {
      return NextResponse.json({ success: false, message: "Email is required" }, { status: 400 });
    }

    // Check if current user is admin
    const currentMember = await prisma.projectMember.findFirst({
      where: { projectId, userId: user.id, removedAt: null },
    });

    if (!currentMember || currentMember.role !== "admin") {
      return NextResponse.json({ success: false, message: "Only admins can add members" }, { status: 403 });
    }

    // Find user by email in workspace
    const targetUser = await prisma.user.findFirst({
      where: {
        email,
        workspaces: {
          some: { workspaceId: user.workspaceId },
        },
      },
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, message: "User not found in workspace. They must be part of the workspace first." },
        { status: 404 }
      );
    }

    // Check if already a member
    const existingMember = await prisma.projectMember.findFirst({
      where: { projectId, userId: targetUser.id },
    });

    if (existingMember) {
      if (existingMember.removedAt) {
        // Re-add removed member
        const member = await prisma.projectMember.update({
          where: { id: existingMember.id },
          data: { removedAt: null, role },
          include: {
            user: {
              select: { id: true, name: true, email: true, image: true },
            },
          },
        });

        return NextResponse.json({
          success: true,
          data: member,
        });
      }

      return NextResponse.json({ success: false, message: "User is already a member" }, { status: 400 });
    }

    const member = await prisma.projectMember.create({
      data: {
        projectId,
        userId: targetUser.id,
        role,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: member,
    });
  } catch (error) {
    console.error("[Members API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to add member" }, { status: 500 });
  }
}
