import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/tasks/:id/subtasks
 * List all subtasks (checklist items) for a task
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;

    // Verify task exists and user has access
    const task = await prisma.task.findUnique({
      where: { id: taskId },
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
    });

    if (!task) {
      return NextResponse.json({ success: false, message: "Task not found" }, { status: 404 });
    }

    if (task.column.board.project.workspaceId !== user.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const subtasks = await prisma.subtask.findMany({
      where: { taskId },
      orderBy: { position: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: subtasks,
    });
  } catch (error) {
    console.error("[Subtasks API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch subtasks" }, { status: 500 });
  }
}

/**
 * POST /api/tasks/:id/subtasks
 * Create a subtask (checklist item)
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;
    const body = await request.json();
    const { title } = body;

    if (!title?.trim()) {
      return NextResponse.json({ success: false, message: "Title is required" }, { status: 400 });
    }

    // Verify task exists and user has access
    const task = await prisma.task.findUnique({
      where: { id: taskId },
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
    });

    if (!task) {
      return NextResponse.json({ success: false, message: "Task not found" }, { status: 404 });
    }

    if (task.column.board.project.workspaceId !== user.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    // Get position for new subtask
    const lastSubtask = await prisma.subtask.findFirst({
      where: { taskId },
      orderBy: { position: "desc" },
    });

    const subtask = await prisma.subtask.create({
      data: {
        title: title.trim(),
        taskId,
        position: (lastSubtask?.position ?? -1) + 1,
      },
    });

    return NextResponse.json({
      success: true,
      data: subtask,
    });
  } catch (error) {
    console.error("[Subtasks API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create subtask" }, { status: 500 });
  }
}
