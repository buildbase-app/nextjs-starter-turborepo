import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/tasks/:id/subtasks
 * List all subtasks for a task
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: parentId } = await params;

    const subtasks = await prisma.task.findMany({
      where: { parentId },
      include: {
        assignee: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
      orderBy: { order: "asc" },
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
 * Create a subtask
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: parentId } = await params;
    const body = await request.json();
    const { title, assigneeId } = body;

    if (!title?.trim()) {
      return NextResponse.json({ success: false, message: "Title is required" }, { status: 400 });
    }

    // Get parent task to inherit column and project info
    const parentTask = await prisma.task.findUnique({
      where: { id: parentId },
      include: {
        column: {
          include: {
            board: {
              include: { project: true },
            },
          },
        },
      },
    });

    if (!parentTask) {
      return NextResponse.json({ success: false, message: "Parent task not found" }, { status: 404 });
    }

    // Generate key for subtask
    const project = await prisma.project.update({
      where: { id: parentTask.column.board.projectId },
      data: { taskCounter: { increment: 1 } },
    });

    const taskKey = `${project.key}-${project.taskCounter + 1}`;

    // Get order for new subtask
    const lastSubtask = await prisma.task.findFirst({
      where: { parentId },
      orderBy: { order: "desc" },
    });

    const subtask = await prisma.task.create({
      data: {
        key: taskKey,
        title: title.trim(),
        columnId: parentTask.columnId,
        parentId,
        reporterId: user.id,
        assigneeId,
        type: "SUBTASK",
        status: "TODO",
        priority: parentTask.priority,
        order: (lastSubtask?.order ?? -1) + 1,
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true, image: true },
        },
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
