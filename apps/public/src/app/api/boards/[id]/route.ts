import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/boards/:id
 * Get a single board with columns and tasks
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const board = await prisma.board.findUnique({
      where: { id, isActive: true },
      include: {
        project: {
          select: { id: true, name: true, key: true },
        },
        columns: {
          orderBy: { order: "asc" },
          include: {
            tasks: {
              orderBy: { order: "asc" },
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
            },
          },
        },
      },
    });

    if (!board) {
      return NextResponse.json(
        { success: false, message: "Board not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: board,
    });
  } catch (error) {
    console.error("[Boards API] GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch board" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/boards/:id
 * Update a board
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, type } = body;

    const board = await prisma.board.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(type && { type }),
      },
    });

    return NextResponse.json({
      success: true,
      data: board,
    });
  } catch (error) {
    console.error("[Boards API] PUT Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update board" },
      { status: 500 }
    );
  }
}
