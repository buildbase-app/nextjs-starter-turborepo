import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/projects/:id/sprints
 * List all sprints for a project
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    const sprints = await prisma.sprint.findMany({
      where: { projectId },
      include: {
        tasks: {
          include: {
            assignee: {
              select: { id: true, name: true, email: true, image: true },
            },
          },
          orderBy: { order: "asc" },
        },
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: [{ status: "asc" }, { order: "asc" }],
    });

    return NextResponse.json({
      success: true,
      data: sprints,
    });
  } catch (error) {
    console.error("[Sprints API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch sprints" }, { status: 500 });
  }
}

/**
 * POST /api/projects/:id/sprints
 * Create a new sprint
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;
    const body = await request.json();
    const { name, goal, startDate, endDate } = body;

    if (!name) {
      return NextResponse.json({ success: false, message: "Sprint name is required" }, { status: 400 });
    }

    // Get the highest order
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
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: sprint,
    });
  } catch (error) {
    console.error("[Sprints API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create sprint" }, { status: 500 });
  }
}
