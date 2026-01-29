import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

/**
 * GET /api/projects
 * List all projects for the current user's workspace
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const search = url.searchParams.get("search") || "";

    const projects = await prisma.project.findMany({
      where: {
        workspaceId: user.workspaceId,
        isActive: true,
        ...(search && {
          OR: [{ name: { contains: search, mode: "insensitive" } }, { key: { contains: search, mode: "insensitive" } }],
        }),
      },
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
    });

    return NextResponse.json({
      success: true,
      data: projects,
    });
  } catch (error) {
    console.error("[Projects API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch projects" }, { status: 500 });
  }
}

/**
 * POST /api/projects
 * Create a new project
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, key, description, icon, color } = body;

    if (!name || !key) {
      return NextResponse.json({ success: false, message: "Name and key are required" }, { status: 400 });
    }

    // Check for duplicate key
    const existing = await prisma.project.findFirst({
      where: { key, workspaceId: user.workspaceId },
    });

    if (existing) {
      return NextResponse.json({ success: false, message: "Project key already exists" }, { status: 400 });
    }

    // Create project with default board
    const project = await prisma.project.create({
      data: {
        name,
        key: key.toUpperCase(),
        description,
        icon,
        color,
        workspaceId: user.workspaceId,
        members: {
          create: {
            userId: user.id,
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
          select: { id: true, name: true, type: true },
        },
        _count: {
          select: { members: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: project,
    });
  } catch (error) {
    console.error("[Projects API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create project" }, { status: 500 });
  }
}
