import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string; memberId: string }>;
}

/**
 * PUT /api/projects/:id/members/:memberId
 * Update member role
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId, memberId } = await params;
    const body = await request.json();
    const { role } = body;

    if (!role || !["admin", "member", "viewer"].includes(role)) {
      return NextResponse.json(
        { success: false, message: "Valid role is required (admin, member, viewer)" },
        { status: 400 }
      );
    }

    // Check if current user is admin
    const currentMember = await prisma.projectMember.findFirst({
      where: { projectId, userId: user.id, removedAt: null },
    });

    if (!currentMember || currentMember.role !== "admin") {
      return NextResponse.json({ success: false, message: "Only admins can change roles" }, { status: 403 });
    }

    // Can't change own role if you're the only admin
    const targetMember = await prisma.projectMember.findUnique({
      where: { id: memberId },
    });

    if (!targetMember || targetMember.projectId !== projectId) {
      return NextResponse.json({ success: false, message: "Member not found" }, { status: 404 });
    }

    if (targetMember.userId === user.id && targetMember.role === "admin" && role !== "admin") {
      const adminCount = await prisma.projectMember.count({
        where: { projectId, role: "admin", removedAt: null },
      });

      if (adminCount <= 1) {
        return NextResponse.json(
          { success: false, message: "Cannot remove the only admin. Assign another admin first." },
          { status: 400 }
        );
      }
    }

    const member = await prisma.projectMember.update({
      where: { id: memberId },
      data: { role },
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
    console.error("[Member API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update member" }, { status: 500 });
  }
}

/**
 * DELETE /api/projects/:id/members/:memberId
 * Remove member from project
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId, memberId } = await params;

    // Check if current user is admin
    const currentMember = await prisma.projectMember.findFirst({
      where: { projectId, userId: user.id, removedAt: null },
    });

    if (!currentMember || currentMember.role !== "admin") {
      // Users can remove themselves
      const targetMember = await prisma.projectMember.findUnique({
        where: { id: memberId },
      });

      if (!targetMember || targetMember.userId !== user.id) {
        return NextResponse.json({ success: false, message: "Only admins can remove members" }, { status: 403 });
      }
    }

    const targetMember = await prisma.projectMember.findUnique({
      where: { id: memberId },
    });

    if (!targetMember || targetMember.projectId !== projectId) {
      return NextResponse.json({ success: false, message: "Member not found" }, { status: 404 });
    }

    // Can't remove the only admin
    if (targetMember.role === "admin") {
      const adminCount = await prisma.projectMember.count({
        where: { projectId, role: "admin", removedAt: null },
      });

      if (adminCount <= 1) {
        return NextResponse.json(
          { success: false, message: "Cannot remove the only admin. Assign another admin first." },
          { status: 400 }
        );
      }
    }

    // Soft delete
    await prisma.projectMember.update({
      where: { id: memberId },
      data: { removedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      message: "Member removed",
    });
  } catch (error) {
    console.error("[Member API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to remove member" }, { status: 500 });
  }
}
