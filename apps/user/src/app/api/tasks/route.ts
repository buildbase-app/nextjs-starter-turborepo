import { NextRequest, NextResponse } from "next/server";
import { prisma, logActivity, ActivityType, createNotification, NotificationType } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

/**
 * GET /api/tasks
 * List tasks with filters
 *
 * Query params:
 * - projectId: filter by project
 * - columnId: filter by column
 * - q: full-text search in title/description (case-insensitive)
 * - assigneeId: filter by assignee
 * - labelIds: comma-separated label IDs (OR match)
 * - priority: filter by priority (low|medium|high|urgent or enum values)
 * - status: filter by column/status (columnId)
 * - dueBefore: due date before (ISO date string)
 * - dueAfter: due date after (ISO date string)
 * - sprintId: filter by sprint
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
    const q = url.searchParams.get("q");
    const assigneeId = url.searchParams.get("assigneeId");
    const labelIdsParam = url.searchParams.get("labelIds");
    const priority = url.searchParams.get("priority");
    const status = url.searchParams.get("status"); // Can be columnId for status filter
    const dueBefore = url.searchParams.get("dueBefore");
    const dueAfter = url.searchParams.get("dueAfter");
    const sprintId = url.searchParams.get("sprintId");

    // Parse labelIds from comma-separated string
    const labelIds = labelIdsParam ? labelIdsParam.split(",").filter(Boolean) : null;

    // Build where clause with AND logic
    const where: any = {
      column: {
        board: {
          project: {
            workspaceId: user.workspaceId,
            isActive: true,
          },
        },
      },
    };

    // Project filter
    if (projectId) {
      where.column = {
        ...where.column,
        board: {
          ...where.column?.board,
          projectId,
        },
      };
    }

    // Column filter (direct columnId param takes precedence)
    if (columnId) {
      where.columnId = columnId;
    } else if (status) {
      // status param can also be used as columnId filter
      where.columnId = status;
    }

    // Full-text search in title and description (case-insensitive)
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    // Assignee filter
    if (assigneeId) {
      where.assigneeId = assigneeId;
    }

    // Labels filter (OR match - task has any of the specified labels)
    if (labelIds && labelIds.length > 0) {
      where.labelIds = { hasSome: labelIds };
    }

    // Priority filter (support both short names and enum values)
    if (priority) {
      // Map common names to enum values
      const priorityMap: Record<string, string> = {
        lowest: "LOWEST",
        low: "LOW",
        medium: "MEDIUM",
        high: "HIGH",
        highest: "HIGHEST",
        urgent: "HIGHEST", // Map "urgent" to HIGHEST
      };
      const normalizedPriority = priorityMap[priority.toLowerCase()] || priority.toUpperCase();
      where.priority = normalizedPriority;
    }

    // Due date filters
    if (dueBefore || dueAfter) {
      where.dueDate = {};
      if (dueBefore) {
        where.dueDate.lt = new Date(dueBefore);
      }
      if (dueAfter) {
        where.dueDate.gt = new Date(dueAfter);
      }
    }

    // Sprint filter
    if (sprintId) {
      where.sprintId = sprintId;
    }

    const tasks = await prisma.task.findMany({
      where,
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

    // Log activity for task creation
    await logActivity(task.id, user.id, ActivityType.CREATED);

    // Notify assignee if task is assigned to someone else
    if (assigneeId && assigneeId !== user.id) {
      await createNotification(
        assigneeId,
        NotificationType.assigned,
        `You've been assigned to ${taskKey}`,
        `${user.name || "Someone"} assigned you to "${title}"`,
        `/tasks/${task.id}`,
        task.id,
        column.board.projectId
      );
    }

    return NextResponse.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("[Tasks API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create task" }, { status: 500 });
  }
}
