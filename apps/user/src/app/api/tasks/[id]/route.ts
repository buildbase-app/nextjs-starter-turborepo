import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/tasks/:id
 * Get a single task with all details
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        assignee: {
          select: { id: true, name: true, email: true, image: true },
        },
        reporter: {
          select: { id: true, name: true, email: true, image: true },
        },
        column: {
          include: {
            board: {
              include: {
                project: {
                  select: { id: true, name: true, key: true, workspaceId: true },
                },
              },
            },
          },
        },
        sprint: {
          select: { id: true, name: true, status: true },
        },
        parent: {
          select: { id: true, key: true, title: true },
        },
        subtasks: {
          select: { id: true, key: true, title: true, status: true },
        },
        comments: {
          include: {
            author: {
              select: { id: true, name: true, email: true, image: true },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        attachments: {
          include: {
            uploader: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ success: false, message: "Task not found" }, { status: 404 });
    }

    // Verify user has access to this task's workspace
    if (task.column.board.project.workspaceId !== user.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("[Tasks API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch task" }, { status: 500 });
  }
}

/**
 * PUT /api/tasks/:id
 * Update a task
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const {
      title,
      description,
      columnId,
      assigneeId,
      priority,
      type,
      status,
      sprintId,
      storyPoints,
      dueDate,
      startDate,
      order,
      labelIds,
    } = body;

    // Build update data
    const updateData: any = {
      ...(title && { title }),
      ...(description !== undefined && { description }),
      ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
      ...(priority && { priority }),
      ...(type && { type }),
      ...(status && { status }),
      ...(sprintId !== undefined && { sprintId: sprintId || null }),
      ...(storyPoints !== undefined && { storyPoints }),
      ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
      ...(order !== undefined && { order }),
      ...(labelIds !== undefined && { labelIds }),
    };

    // Handle column move
    if (columnId) {
      updateData.columnId = columnId;
      if (order === undefined) {
        const lastTask = await prisma.task.findFirst({
          where: { columnId },
          orderBy: { order: "desc" },
        });
        updateData.order = (lastTask?.order ?? -1) + 1;
      }
    }

    // Handle completedAt based on status
    if (status === "DONE") {
      updateData.completedAt = new Date();
    } else if (status && status !== "DONE") {
      updateData.completedAt = null;
    }

    const task = await prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        assignee: {
          select: { id: true, name: true, email: true, image: true },
        },
        reporter: {
          select: { id: true, name: true, email: true, image: true },
        },
        column: {
          select: { id: true, name: true },
        },
        _count: {
          select: { comments: true, subtasks: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("[Tasks API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update task" }, { status: 500 });
  }
}

/**
 * DELETE /api/tasks/:id
 * Delete a task
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await prisma.task.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Task deleted",
    });
  } catch (error) {
    console.error("[Tasks API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete task" }, { status: 500 });
  }
}
