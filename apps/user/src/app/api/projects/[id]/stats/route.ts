import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/projects/:id/stats
 * Get comprehensive project statistics
 *
 * Returns:
 * - totalTasks: Total number of tasks in the project
 * - completedTasks: Number of completed tasks (status = DONE)
 * - tasksByStatus: Object with task counts per column/status
 * - tasksByPriority: Object with task counts per priority level
 * - tasksByAssignee: Array of {user, count} for each assignee
 * - overdueTasks: Count of tasks past their due date
 * - dueSoon: Count of tasks due within 7 days
 * - recentActivity: Last 10 activities in the project
 * - sprintProgress: Active sprint progress (if any)
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Verify project exists and user has access
    const project = await prisma.project.findUnique({
      where: { id: projectId, workspaceId: user.workspaceId, isActive: true },
      select: { id: true, name: true },
    });

    if (!project) {
      return NextResponse.json({ success: false, message: "Project not found" }, { status: 404 });
    }

    // Get all tasks for this project
    const allTasks = await prisma.task.findMany({
      where: {
        column: {
          board: {
            projectId,
            isActive: true,
          },
        },
      },
      select: {
        id: true,
        status: true,
        priority: true,
        assigneeId: true,
        dueDate: true,
        columnId: true,
        sprintId: true,
      },
    });

    // Total and completed tasks
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(t => t.status === "DONE").length;

    // Tasks by status (using column counts)
    const columns = await prisma.column.findMany({
      where: {
        board: {
          projectId,
          isActive: true,
        },
      },
      select: {
        id: true,
        name: true,
        _count: {
          select: { tasks: true },
        },
      },
    });

    const tasksByStatus: Record<string, number> = {};
    columns.forEach(col => {
      tasksByStatus[col.name] = col._count.tasks;
    });

    // Tasks by priority
    const tasksByPriority: Record<string, number> = {
      HIGHEST: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
      LOWEST: 0,
    };
    allTasks.forEach(task => {
      if (task.priority && task.priority in tasksByPriority) {
        tasksByPriority[task.priority] = (tasksByPriority[task.priority] ?? 0) + 1;
      }
    });

    // Tasks by assignee
    const assigneeCounts: Record<string, number> = {};
    const unassignedCount = allTasks.filter(t => !t.assigneeId).length;

    allTasks.forEach(task => {
      if (task.assigneeId) {
        assigneeCounts[task.assigneeId] = (assigneeCounts[task.assigneeId] || 0) + 1;
      }
    });

    // Fetch user details for assignees
    const assigneeIds = Object.keys(assigneeCounts);
    const assigneeUsers = await prisma.user.findMany({
      where: { id: { in: assigneeIds } },
      select: { id: true, name: true, email: true, image: true },
    });

    const tasksByAssignee = assigneeUsers.map(assignee => ({
      user: assignee,
      count: assigneeCounts[assignee.id] || 0,
    }));

    // Add unassigned count if there are unassigned tasks
    if (unassignedCount > 0) {
      tasksByAssignee.push({
        user: { id: "unassigned", name: "Unassigned", email: "", image: null },
        count: unassignedCount,
      });
    }

    // Sort by count descending
    tasksByAssignee.sort((a, b) => b.count - a.count);

    // Overdue tasks (past due date, not completed)
    const now = new Date();
    const overdueTasks = allTasks.filter(t => t.dueDate && t.dueDate < now && t.status !== "DONE").length;

    // Due soon (within 7 days, not completed)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    const dueSoon = allTasks.filter(
      t => t.dueDate && t.dueDate >= now && t.dueDate <= sevenDaysFromNow && t.status !== "DONE"
    ).length;

    // Recent activity (last 10 activities for tasks in this project)
    const projectTaskIds = allTasks.map(t => t.id);
    const recentActivity = await prisma.activity.findMany({
      where: {
        taskId: { in: projectTaskIds },
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
        task: {
          select: { id: true, key: true, title: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    // Sprint progress (active sprint if any)
    const activeSprint = await prisma.sprint.findFirst({
      where: {
        projectId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        name: true,
        goal: true,
        startDate: true,
        endDate: true,
        _count: {
          select: { tasks: true },
        },
      },
    });

    let sprintProgress = null;
    if (activeSprint) {
      const sprintCompletedTasks = await prisma.task.count({
        where: {
          sprintId: activeSprint.id,
          status: "DONE",
        },
      });

      const totalSprintTasks = activeSprint._count.tasks;
      sprintProgress = {
        sprint: {
          id: activeSprint.id,
          name: activeSprint.name,
          goal: activeSprint.goal,
          startDate: activeSprint.startDate,
          endDate: activeSprint.endDate,
        },
        totalTasks: totalSprintTasks,
        completedTasks: sprintCompletedTasks,
        progress: totalSprintTasks > 0 ? Math.round((sprintCompletedTasks / totalSprintTasks) * 100) : 0,
      };
    }

    return NextResponse.json({
      success: true,
      data: {
        totalTasks,
        completedTasks,
        tasksByStatus,
        tasksByPriority,
        tasksByAssignee,
        overdueTasks,
        dueSoon,
        recentActivity,
        sprintProgress,
      },
    });
  } catch (error) {
    console.error("[Project Stats API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch project stats" }, { status: 500 });
  }
}
