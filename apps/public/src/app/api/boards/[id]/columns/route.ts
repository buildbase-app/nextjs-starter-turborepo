import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/boards/:id/columns
 * Add a new column to a board
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: boardId } = await params;
    const body = await request.json();
    const { name, color, wipLimit } = body;

    if (!name) {
      return NextResponse.json(
        { success: false, message: "Column name is required" },
        { status: 400 }
      );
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
    return NextResponse.json(
      { success: false, message: "Failed to create column" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/boards/:id/columns
 * Reorder columns
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: boardId } = await params;
    const body = await request.json();
    const { columns } = body; // Array of { id, order }

    if (!Array.isArray(columns)) {
      return NextResponse.json(
        { success: false, message: "columns array is required" },
        { status: 400 }
      );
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
    return NextResponse.json(
      { success: false, message: "Failed to reorder columns" },
      { status: 500 }
    );
  }
}
