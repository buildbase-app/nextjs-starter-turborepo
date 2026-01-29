import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/subtasks/:id
 * Update a subtask (title, completed, position)
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { title, completed, position } = body;

    // Verify subtask exists and user has access
    const existingSubtask = await prisma.subtask.findUnique({
      where: { id },
      include: {
        task: {
          include: {
            column: {
              include: {
                board: {
                  include: {
                    project: {
                      select: { workspaceId: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!existingSubtask) {
      return NextResponse.json({ success: false, message: "Subtask not found" }, { status: 404 });
    }

    if (existingSubtask.task.column.board.project.workspaceId !== user.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    // Build update data
    const updateData: { title?: string; completed?: boolean; position?: number } = {};

    if (title !== undefined) {
      if (!title?.trim()) {
        return NextResponse.json({ success: false, message: "Title cannot be empty" }, { status: 400 });
      }
      updateData.title = title.trim();
    }

    if (completed !== undefined) {
      updateData.completed = Boolean(completed);
    }

    if (position !== undefined) {
      updateData.position = Number(position);
    }

    const subtask = await prisma.subtask.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: subtask,
    });
  } catch (error) {
    console.error("[Subtasks API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update subtask" }, { status: 500 });
  }
}

/**
 * DELETE /api/subtasks/:id
 * Delete a subtask
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Verify subtask exists and user has access
    const existingSubtask = await prisma.subtask.findUnique({
      where: { id },
      include: {
        task: {
          include: {
            column: {
              include: {
                board: {
                  include: {
                    project: {
                      select: { workspaceId: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!existingSubtask) {
      return NextResponse.json({ success: false, message: "Subtask not found" }, { status: 404 });
    }

    if (existingSubtask.task.column.board.project.workspaceId !== user.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    await prisma.subtask.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Subtask deleted",
    });
  } catch (error) {
    console.error("[Subtasks API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete subtask" }, { status: 500 });
  }
}
