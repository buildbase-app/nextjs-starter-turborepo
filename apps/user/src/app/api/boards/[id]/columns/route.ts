import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/boards/:id/columns
 * Add a new column to a board
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: boardId } = await params;
    const body = await request.json();
    const { name, color, wipLimit } = body;

    if (!name) {
      return NextResponse.json({ success: false, message: "Column name is required" }, { status: 400 });
    }

    // Verify board belongs to user's workspace
    const board = await prisma.board.findUnique({
      where: { id: boardId },
      include: { project: { select: { workspaceId: true } } },
    });

    if (!board || board.project.workspaceId !== user.workspaceId) {
      return NextResponse.json({ success: false, message: "Board not found" }, { status: 404 });
    }

    // Get the highest order
    const lastColumn = await prisma.column.findFirst({
      where: { boardId },
      orderBy: { order: "desc" },
    });

    const column = await prisma.column.create({
      data: {
        name,
        color,
        wipLimit,
        boardId,
        order: (lastColumn?.order ?? -1) + 1,
      },
    });

    return NextResponse.json({
      success: true,
      data: column,
    });
  } catch (error) {
    console.error("[Columns API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create column" }, { status: 500 });
  }
}

/**
 * PUT /api/boards/:id/columns
 * Reorder columns
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: boardId } = await params;
    const body = await request.json();
    const { columns } = body;

    if (!Array.isArray(columns)) {
      return NextResponse.json({ success: false, message: "columns array is required" }, { status: 400 });
    }

    // Update each column's order
    await Promise.all(
      columns.map(({ id, order }: { id: string; order: number }) =>
        prisma.column.update({
          where: { id, boardId },
          data: { order },
        })
      )
    );

    return NextResponse.json({
      success: true,
      message: "Columns reordered",
    });
  } catch (error) {
    console.error("[Columns API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to reorder columns" }, { status: 500 });
  }
}
