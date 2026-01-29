import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/projects/:id/members
 * Get project members
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId } = await params;

    const members = await prisma.projectMember.findMany({
      where: { projectId, removedAt: null },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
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
    return NextResponse.json(
      { success: false, message: "Failed to fetch members" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/projects/:id/members
 * Add a member to the project
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId } = await params;
    const body = await request.json();
    const { userId, role = "member" } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "userId is required" },
        { status: 400 }
      );
    }

    // Check if already a member
    const existingMember = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: { userId, projectId },
      },
    });

    if (existingMember) {
      if (existingMember.removedAt) {
        // Reactivate membership
        const member = await prisma.projectMember.update({
          where: { id: existingMember.id },
          data: { removedAt: null, role },
          include: {
            user: {
              select: { id: true, name: true, email: true, image: true },
            },
          },
        });
        return NextResponse.json({ success: true, data: member });
      }
      return NextResponse.json(
        { success: false, message: "User is already a member" },
        { status: 400 }
      );
    }

    const member = await prisma.projectMember.create({
      data: {
        userId,
        projectId,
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
    return NextResponse.json(
      { success: false, message: "Failed to add member" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/projects/:id/members
 * Update member role
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId } = await params;
    const body = await request.json();
    const { memberId, role } = body;

    if (!memberId || !role) {
      return NextResponse.json(
        { success: false, message: "memberId and role are required" },
        { status: 400 }
      );
    }

    const member = await prisma.projectMember.update({
      where: { id: memberId, projectId },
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
    console.error("[Members API] PUT Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update member" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/projects/:id/members
 * Remove a member from the project
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const memberId = searchParams.get("memberId");

    if (!memberId) {
      return NextResponse.json(
        { success: false, message: "memberId is required" },
        { status: 400 }
      );
    }

    // Soft delete
    await prisma.projectMember.update({
      where: { id: memberId, projectId },
      data: { removedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      message: "Member removed",
    });
  } catch (error) {
    console.error("[Members API] DELETE Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to remove member" },
      { status: 500 }
    );
  }
}
