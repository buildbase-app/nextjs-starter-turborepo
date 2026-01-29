import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/sprints/:id
 * Get a single sprint with tasks
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const sprint = await prisma.sprint.findUnique({
      where: { id },
      include: {
        project: {
          select: { id: true, name: true, key: true },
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
      return NextResponse.json(
        { success: false, message: "Sprint not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: sprint,
    });
  } catch (error) {
    console.error("[Sprints API] GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch sprint" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/sprints/:id
 * Update a sprint
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, goal, status, startDate, endDate, order } = body;

    const updateData: any = {
      ...(name && { name }),
      ...(goal !== undefined && { goal }),
      ...(status && { status }),
      ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      ...(order !== undefined && { order }),
    };

    // If completing sprint
    if (status === "COMPLETED") {
      updateData.completedAt = new Date();
    }

    // If starting sprint, ensure only one active sprint
    if (status === "ACTIVE") {
      const sprint = await prisma.sprint.findUnique({ where: { id } });
      if (sprint) {
        await prisma.sprint.updateMany({
          where: { projectId: sprint.projectId, status: "ACTIVE" },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
      }
      updateData.startDate = updateData.startDate || new Date();
    }

    const updatedSprint = await prisma.sprint.update({
      where: { id },
      data: updateData,
      include: {
        tasks: {
          select: { id: true, status: true, storyPoints: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedSprint,
    });
  } catch (error) {
    console.error("[Sprints API] PUT Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update sprint" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/sprints/:id
 * Delete a sprint (moves tasks to backlog)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Remove tasks from sprint (move to backlog)
    await prisma.task.updateMany({
      where: { sprintId: id },
      data: { sprintId: null },
    });

    // Delete sprint
    await prisma.sprint.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Sprint deleted, tasks moved to backlog",
    });
  } catch (error) {
    console.error("[Sprints API] DELETE Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete sprint" },
      { status: 500 }
    );
  }
}
