import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

/**
 * GET /api/tasks
 * Get tasks with filtering
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const columnId = searchParams.get("columnId");
    const projectId = searchParams.get("projectId");
    const sprintId = searchParams.get("sprintId");
    const assigneeId = searchParams.get("assigneeId");
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    const where: any = {};

    if (columnId) where.columnId = columnId;
    if (sprintId) where.sprintId = sprintId;
    if (assigneeId) where.assigneeId = assigneeId;
    if (status) where.status = status;
    if (type) where.type = type;

    if (projectId) {
      where.column = {
        board: {
          projectId,
        },
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { key: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          assignee: {
            select: { id: true, name: true, email: true, image: true },
          },
          reporter: {
            select: { id: true, name: true, email: true, image: true },
          },
          column: {
            select: { id: true, name: true },
          },
          _count: {
            select: { comments: true, subtasks: true },
          },
        },
        orderBy: { order: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.task.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: tasks,
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("[Tasks API] GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tasks
 * Create a new task
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      description,
      columnId,
      reporterId,
      assigneeId,
      priority,
      type,
      sprintId,
      parentId,
      storyPoints,
      dueDate,
      labelIds,
    } = body;

    if (!title || !columnId || !reporterId) {
      return NextResponse.json(
        { success: false, message: "title, columnId, and reporterId are required" },
        { status: 400 }
      );
    }

    // Get the column to find the project
    const column = await prisma.column.findUnique({
      where: { id: columnId },
      include: {
        board: {
          include: {
            project: true,
          },
        },
      },
    });

    if (!column) {
      return NextResponse.json(
        { success: false, message: "Column not found" },
        { status: 404 }
      );
    }

    // Increment project task counter and generate key
    const project = await prisma.project.update({
      where: { id: column.board.projectId },
      data: { taskCounter: { increment: 1 } },
    });

    const taskKey = `${project.key}-${project.taskCounter + 1}`;

    // Get highest order in column
    const lastTask = await prisma.task.findFirst({
      where: { columnId },
      orderBy: { order: "desc" },
    });

    const task = await prisma.task.create({
      data: {
        key: taskKey,
        title,
        description,
        columnId,
        reporterId,
        assigneeId,
        priority: priority || "MEDIUM",
        type: type || "TASK",
        sprintId,
        parentId,
        storyPoints,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        labelIds: labelIds || [],
        order: (lastTask?.order ?? -1) + 1,
        status: "TODO",
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true, image: true },
        },
        reporter: {
          select: { id: true, name: true, email: true, image: true },
        },
        column: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("[Tasks API] POST Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create task" },
      { status: 500 }
    );
  }
}
