import { NextRequest, NextResponse } from "next/server";
import { prisma, logActivity, ActivityType, createNotification, NotificationType } from "@cms/database";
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

    // Fetch existing task to compare changes
    const existingTask = await prisma.task.findUnique({
      where: { id },
      include: {
        column: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    });

    if (!existingTask) {
      return NextResponse.json({ success: false, message: "Task not found" }, { status: 404 });
    }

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

    // Log activities for changes
    // Column move
    if (columnId && columnId !== existingTask.columnId) {
      await logActivity(id, user.id, ActivityType.MOVED, "column", existingTask.column.name, task.column.name);
    }

    // Assignee change
    if (assigneeId !== undefined && assigneeId !== existingTask.assigneeId) {
      await logActivity(
        id,
        user.id,
        ActivityType.ASSIGNED,
        "assignee",
        existingTask.assignee?.name || null,
        task.assignee?.name || null
      );

      // Notify new assignee if different from current user
      if (assigneeId && assigneeId !== user.id) {
        // Get project ID for the notification
        const taskWithProject = await prisma.task.findUnique({
          where: { id },
          select: {
            key: true,
            title: true,
            column: { select: { board: { select: { projectId: true } } } },
          },
        });
        if (taskWithProject) {
          await createNotification(
            assigneeId,
            NotificationType.assigned,
            `You've been assigned to ${taskWithProject.key}`,
            `${user.name || "Someone"} assigned you to "${taskWithProject.title}"`,
            `/tasks/${id}`,
            id,
            taskWithProject.column.board.projectId
          );
        }
      }
    }

    // Log other field updates
    const fieldsToTrack: Array<{
      field: string;
      bodyKey: string;
      oldVal: () => string | null;
      newVal: () => string | null;
    }> = [
      { field: "title", bodyKey: "title", oldVal: () => existingTask.title, newVal: () => title },
      {
        field: "description",
        bodyKey: "description",
        oldVal: () => existingTask.description || null,
        newVal: () => description ?? null,
      },
      { field: "priority", bodyKey: "priority", oldVal: () => existingTask.priority, newVal: () => priority },
      { field: "status", bodyKey: "status", oldVal: () => existingTask.status, newVal: () => status },
      { field: "type", bodyKey: "type", oldVal: () => existingTask.type, newVal: () => type },
      {
        field: "storyPoints",
        bodyKey: "storyPoints",
        oldVal: () => existingTask.storyPoints?.toString() || null,
        newVal: () => storyPoints?.toString() ?? null,
      },
      {
        field: "dueDate",
        bodyKey: "dueDate",
        oldVal: () => existingTask.dueDate?.toISOString() || null,
        newVal: () => dueDate || null,
      },
      {
        field: "startDate",
        bodyKey: "startDate",
        oldVal: () => existingTask.startDate?.toISOString() || null,
        newVal: () => startDate || null,
      },
    ];

    for (const { field, bodyKey, oldVal, newVal } of fieldsToTrack) {
      const newValue = body[bodyKey];
      if (newValue !== undefined) {
        const old = oldVal();
        const current = newVal();
        if (old !== current) {
          await logActivity(id, user.id, ActivityType.UPDATED, field, old, current);
        }
      }
    }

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
