import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

/**
 * GET /api/tasks
 * List tasks with filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId");
    const columnId = url.searchParams.get("columnId");
    const assigneeId = url.searchParams.get("assigneeId");
    const status = url.searchParams.get("status");
    const priority = url.searchParams.get("priority");

    const tasks = await prisma.task.findMany({
      where: {
        column: {
          board: {
            project: {
              workspaceId: user.workspaceId,
              isActive: true,
            },
          },
        },
        ...(projectId && {
          column: {
            board: {
              projectId,
            },
          },
        }),
        ...(columnId && { columnId }),
        ...(assigneeId && { assigneeId }),
        ...(status && { status: status as any }),
        ...(priority && { priority: priority as any }),
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true, image: true },
        },
        reporter: {
          select: { id: true, name: true, email: true, image: true },
        },
        column: {
          select: {
            id: true,
            name: true,
            board: {
              select: {
                id: true,
                name: true,
                project: {
                  select: { id: true, name: true, key: true },
                },
              },
            },
          },
        },
        _count: {
          select: { comments: true, subtasks: true },
        },
        subtasks: {
          select: { id: true, status: true },
        },
      },
      orderBy: { order: "asc" },
    });

    // Add subtask progress to each task
    const tasksWithProgress = tasks.map(task => {
      const { subtasks, ...rest } = task;
      const total = subtasks.length;
      const completed = subtasks.filter(s => s.status === "DONE").length;
      return {
        ...rest,
        _subtaskProgress: total > 0 ? { completed, total } : undefined,
      };
    });

    return NextResponse.json({
      success: true,
      data: tasksWithProgress,
    });
  } catch (error) {
    console.error("[Tasks API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch tasks" }, { status: 500 });
  }
}

/**
 * POST /api/tasks
 * Create a new task
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, columnId, assigneeId, priority = "MEDIUM", type = "TASK", dueDate, labelIds } = body;

    if (!title || !columnId) {
      return NextResponse.json({ success: false, message: "Title and columnId are required" }, { status: 400 });
    }

    // Get column to find project and generate key
    const column = await prisma.column.findUnique({
      where: { id: columnId },
      include: {
        board: {
          include: {
            project: true,
          },
        },
        tasks: {
          orderBy: { order: "desc" },
          take: 1,
        },
      },
    });

    if (!column) {
      return NextResponse.json({ success: false, message: "Column not found" }, { status: 404 });
    }

    // Increment task counter and generate key
    const project = await prisma.project.update({
      where: { id: column.board.projectId },
      data: { taskCounter: { increment: 1 } },
    });

    const taskKey = `${project.key}-${project.taskCounter + 1}`;
    const newOrder = (column.tasks[0]?.order ?? -1) + 1;

    const task = await prisma.task.create({
      data: {
        key: taskKey,
        title,
        description,
        columnId,
        reporterId: user.id,
        assigneeId,
        priority: priority as any,
        type: type as any,
        status: "TODO",
        order: newOrder,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        labelIds: labelIds || [],
      },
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
    });

    return NextResponse.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("[Tasks API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create task" }, { status: 500 });
  }
}
