import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/projects/:id
 * Get a single project with boards, members, labels
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id, workspaceId: user.workspaceId, isActive: true },
      include: {
        boards: {
          where: { isActive: true },
          include: {
            columns: {
              orderBy: { order: "asc" },
              include: {
                tasks: {
                  orderBy: { order: "asc" },
                  include: {
                    assignee: {
                      select: { id: true, name: true, email: true, image: true },
                    },
                    reporter: {
                      select: { id: true, name: true, email: true, image: true },
                    },
                    _count: {
                      select: { comments: true, subtasks: true },
                    },
                  },
                },
              },
            },
          },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, image: true },
            },
          },
        },
        labels: {
          orderBy: { name: "asc" },
        },
        sprints: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ success: false, message: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: project,
    });
  } catch (error) {
    console.error("[Projects API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch project" }, { status: 500 });
  }
}

/**
 * PUT /api/projects/:id
 * Update a project
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description, icon, color } = body;

    const project = await prisma.project.update({
      where: { id, workspaceId: user.workspaceId },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(icon !== undefined && { icon }),
        ...(color !== undefined && { color }),
      },
      include: {
        boards: {
          where: { isActive: true },
          select: { id: true, name: true, type: true },
        },
        _count: {
          select: { members: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: project,
    });
  } catch (error) {
    console.error("[Projects API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update project" }, { status: 500 });
  }
}

/**
 * DELETE /api/projects/:id
 * Soft delete a project
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await prisma.project.update({
      where: { id, workspaceId: user.workspaceId },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Project deleted",
    });
  } catch (error) {
    console.error("[Projects API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete project" }, { status: 500 });
  }
}
