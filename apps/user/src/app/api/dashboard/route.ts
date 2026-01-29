import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

/**
 * GET /api/dashboard
 * Get dashboard data: my tasks, recent activity, stats
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    // Get tasks assigned to me
    const myTasks = await prisma.task.findMany({
      where: {
        assigneeId: user.id,
        column: {
          board: {
            project: {
              workspaceId: user.workspaceId,
              isActive: true,
            },
          },
        },
        status: { not: "DONE" },
      },
      include: {
        column: {
          include: {
            board: {
              include: {
                project: {
                  select: { id: true, name: true, key: true, color: true },
                },
              },
            },
          },
        },
      },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { priority: "asc" }],
      take: 10,
    });

    // Get overdue tasks
    const overdueTasks = await prisma.task.count({
      where: {
        assigneeId: user.id,
        column: {
          board: {
            project: {
              workspaceId: user.workspaceId,
              isActive: true,
            },
          },
        },
        status: { not: "DONE" },
        dueDate: { lt: new Date() },
      },
    });

    // Get tasks due today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const tasksDueToday = await prisma.task.count({
      where: {
        assigneeId: user.id,
        column: {
          board: {
            project: {
              workspaceId: user.workspaceId,
              isActive: true,
            },
          },
        },
        status: { not: "DONE" },
        dueDate: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    // Get recent projects
    const recentProjects = await prisma.project.findMany({
      where: {
        workspaceId: user.workspaceId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        key: true,
        color: true,
        icon: true,
        _count: {
          select: { boards: true, members: true },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
    });

    // Get active sprints
    const activeSprints = await prisma.sprint.findMany({
      where: {
        status: "ACTIVE",
        project: {
          workspaceId: user.workspaceId,
          isActive: true,
        },
      },
      include: {
        project: {
          select: { id: true, name: true, key: true, color: true },
        },
        _count: {
          select: { tasks: true },
        },
      },
    });

    // Calculate sprint progress
    const sprintsWithProgress = await Promise.all(
      activeSprints.map(async sprint => {
        const completedTasks = await prisma.task.count({
          where: {
            sprintId: sprint.id,
            status: "DONE",
          },
        });
        return {
          ...sprint,
          completedTasks,
          progress: sprint._count.tasks > 0 ? (completedTasks / sprint._count.tasks) * 100 : 0,
        };
      })
    );

    // Get stats
    const totalTasks = await prisma.task.count({
      where: {
        assigneeId: user.id,
        column: {
          board: {
            project: {
              workspaceId: user.workspaceId,
              isActive: true,
            },
          },
        },
      },
    });

    const completedTasks = await prisma.task.count({
      where: {
        assigneeId: user.id,
        status: "DONE",
        column: {
          board: {
            project: {
              workspaceId: user.workspaceId,
              isActive: true,
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        myTasks,
        recentProjects,
        activeSprints: sprintsWithProgress,
        stats: {
          totalTasks,
          completedTasks,
          overdueTasks,
          tasksDueToday,
        },
      },
    });
  } catch (error) {
    console.error("[Dashboard API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
