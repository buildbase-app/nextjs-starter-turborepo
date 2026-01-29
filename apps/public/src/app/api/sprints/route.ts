import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

/**
 * GET /api/sprints
 * Get sprints for a project
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const projectId = searchParams.get("projectId");
    const status = searchParams.get("status");

    if (!projectId) {
      return NextResponse.json(
        { success: false, message: "projectId is required" },
        { status: 400 }
      );
    }

    const where: any = { projectId };
    if (status) where.status = status;

    const sprints = await prisma.sprint.findMany({
      where,
      include: {
        tasks: {
          select: {
            id: true,
            key: true,
            title: true,
            status: true,
            priority: true,
            storyPoints: true,
            assignee: {
              select: { id: true, name: true, image: true },
            },
          },
        },
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: { order: "asc" },
    });

    // Calculate sprint stats
    const sprintsWithStats = sprints.map((sprint) => {
      const totalPoints = sprint.tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
      const completedPoints = sprint.tasks
        .filter((t) => t.status === "DONE")
        .reduce((sum, t) => sum + (t.storyPoints || 0), 0);
      const completedTasks = sprint.tasks.filter((t) => t.status === "DONE").length;

      return {
        ...sprint,
        stats: {
          totalTasks: sprint.tasks.length,
          completedTasks,
          totalPoints,
          completedPoints,
          progress: sprint.tasks.length > 0 
            ? Math.round((completedTasks / sprint.tasks.length) * 100) 
            : 0,
        },
      };
    });

    return NextResponse.json({
      success: true,
      data: sprintsWithStats,
    });
  } catch (error) {
    console.error("[Sprints API] GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch sprints" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/sprints
 * Create a new sprint
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, goal, projectId, startDate, endDate } = body;

    if (!name || !projectId) {
      return NextResponse.json(
        { success: false, message: "name and projectId are required" },
        { status: 400 }
      );
    }

    // Get next order
    const lastSprint = await prisma.sprint.findFirst({
      where: { projectId },
      orderBy: { order: "desc" },
    });

    const sprint = await prisma.sprint.create({
      data: {
        name,
        goal,
        projectId,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        order: (lastSprint?.order ?? -1) + 1,
        status: "PLANNED",
      },
    });

    return NextResponse.json({
      success: true,
      data: sprint,
    });
  } catch (error) {
    console.error("[Sprints API] POST Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create sprint" },
      { status: 500 }
    );
  }
}
