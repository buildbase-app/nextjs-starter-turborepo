import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/sprints/:id
 * Get a single sprint with tasks
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const sprint = await prisma.sprint.findUnique({
      where: { id },
      include: {
        project: {
          select: { id: true, name: true, key: true, workspaceId: true },
        },
        tasks: {
          include: {
            assignee: {
              select: { id: true, name: true, email: true, image: true },
            },
            column: {
              select: { id: true, name: true },
            },
          },
          orderBy: { order: "asc" },
        },
      },
    });

    if (!sprint) {
      return NextResponse.json({ success: false, message: "Sprint not found" }, { status: 404 });
    }

    if (sprint.project.workspaceId !== user.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      data: sprint,
    });
  } catch (error) {
    console.error("[Sprint API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch sprint" }, { status: 500 });
  }
}

/**
 * PUT /api/sprints/:id
 * Update a sprint (name, goal, dates, status)
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, goal, startDate, endDate, status } = body;

    const updateData: any = {
      ...(name !== undefined && { name }),
      ...(goal !== undefined && { goal }),
      ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
    };

    // Handle status changes
    if (status) {
      updateData.status = status;

      if (status === "ACTIVE") {
        // Check if there's already an active sprint
        const existingSprint = await prisma.sprint.findUnique({
          where: { id },
          select: { projectId: true },
        });

        if (existingSprint) {
          const activeSprint = await prisma.sprint.findFirst({
            where: {
              projectId: existingSprint.projectId,
              status: "ACTIVE",
              id: { not: id },
            },
          });

          if (activeSprint) {
            return NextResponse.json(
              { success: false, message: "Another sprint is already active. Complete it first." },
              { status: 400 }
            );
          }
        }

        if (!updateData.startDate) {
          updateData.startDate = new Date();
        }
      }

      if (status === "COMPLETED") {
        updateData.completedAt = new Date();
      }
    }

    const sprint = await prisma.sprint.update({
      where: { id },
      data: updateData,
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: sprint,
    });
  } catch (error) {
    console.error("[Sprint API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update sprint" }, { status: 500 });
  }
}

/**
 * DELETE /api/sprints/:id
 * Delete a sprint (moves tasks back to backlog)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Remove sprint reference from all tasks
    await prisma.task.updateMany({
      where: { sprintId: id },
      data: { sprintId: null },
    });

    await prisma.sprint.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Sprint deleted",
    });
  } catch (error) {
    console.error("[Sprint API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete sprint" }, { status: 500 });
  }
}
