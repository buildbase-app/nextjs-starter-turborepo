import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

/**
 * GET /api/projects
 * Get all projects for a workspace
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const workspaceId = searchParams.get("workspaceId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search");

    if (!workspaceId) {
      return NextResponse.json(
        { success: false, message: "workspaceId is required" },
        { status: 400 }
      );
    }

    const where: any = {
      workspaceId,
      isActive: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { key: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        include: {
          boards: {
            where: { isActive: true },
            select: { id: true, name: true, type: true },
          },
          _count: {
            select: { members: true },
          },
        },
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.project.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: projects,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("[Projects API] GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch projects" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/projects
 * Create a new project
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, key, description, icon, color, workspaceId, userId } = body;

    if (!name || !key || !workspaceId || !userId) {
      return NextResponse.json(
        { success: false, message: "name, key, workspaceId, and userId are required" },
        { status: 400 }
      );
    }

    // Check if key already exists
    const existingProject = await prisma.project.findUnique({
      where: { key: key.toUpperCase() },
    });

    if (existingProject) {
      return NextResponse.json(
        { success: false, message: `Project key "${key}" already exists` },
        { status: 400 }
      );
    }

    // Create project with default board and columns
    const project = await prisma.project.create({
      data: {
        name,
        key: key.toUpperCase(),
        description,
        icon,
        color,
        workspaceId,
        members: {
          create: {
            userId,
            role: "admin",
          },
        },
        boards: {
          create: {
            name: "Main Board",
            type: "KANBAN",
            isDefault: true,
            columns: {
              create: [
                { name: "To Do", order: 0, color: "#6b7280" },
                { name: "In Progress", order: 1, color: "#3b82f6" },
                { name: "In Review", order: 2, color: "#f59e0b" },
                { name: "Done", order: 3, color: "#22c55e" },
              ],
            },
          },
        },
      },
      include: {
        boards: {
          include: {
            columns: true,
          },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, image: true },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: project,
    });
  } catch (error) {
    console.error("[Projects API] POST Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create project" },
      { status: 500 }
    );
  }
}
