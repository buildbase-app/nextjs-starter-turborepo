import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/columns/:id
 * Update a column (name, color, wipLimit)
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, color, wipLimit } = body;

    const column = await prisma.column.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(color !== undefined && { color }),
        ...(wipLimit !== undefined && { wipLimit }),
      },
    });

    return NextResponse.json({
      success: true,
      data: column,
    });
  } catch (error) {
    console.error("[Column API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update column" }, { status: 500 });
  }
}

/**
 * DELETE /api/columns/:id
 * Delete a column (and optionally move its tasks)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const url = new URL(request.url);
    const moveToColumnId = url.searchParams.get("moveTo");

    const column = await prisma.column.findUnique({
      where: { id },
      include: { tasks: true },
    });

    if (!column) {
      return NextResponse.json({ success: false, message: "Column not found" }, { status: 404 });
    }

    // If column has tasks and no target column specified, prevent deletion
    if (column.tasks.length > 0 && !moveToColumnId) {
      return NextResponse.json(
        {
          success: false,
          message: "Column has tasks. Provide moveTo parameter to move tasks before deletion.",
          taskCount: column.tasks.length,
        },
        { status: 400 }
      );
    }

    // Move tasks to target column if specified
    if (moveToColumnId && column.tasks.length > 0) {
      const targetColumn = await prisma.column.findUnique({
        where: { id: moveToColumnId },
        include: { tasks: { orderBy: { order: "desc" }, take: 1 } },
      });

      if (!targetColumn) {
        return NextResponse.json({ success: false, message: "Target column not found" }, { status: 404 });
      }

      const startOrder = (targetColumn.tasks[0]?.order ?? -1) + 1;

      await Promise.all(
        column.tasks.map((task, index) =>
          prisma.task.update({
            where: { id: task.id },
            data: { columnId: moveToColumnId, order: startOrder + index },
          })
        )
      );
    }

    // Delete the column
    await prisma.column.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Column deleted",
    });
  } catch (error) {
    console.error("[Column API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete column" }, { status: 500 });
  }
}
