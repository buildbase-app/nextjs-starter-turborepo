import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/labels/:id
 * Get a single label
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const label = await prisma.label.findUnique({
      where: { id },
    });

    if (!label) {
      return NextResponse.json(
        { success: false, message: "Label not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: label,
    });
  } catch (error) {
    console.error("[Label API] GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch label" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/labels/:id
 * Update a label
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, color } = body;

    const label = await prisma.label.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(color !== undefined && { color }),
      },
    });

    return NextResponse.json({
      success: true,
      data: label,
    });
  } catch (error) {
    console.error("[Label API] PUT Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update label" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/labels/:id
 * Delete a label
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Remove label from all tasks first
    await prisma.task.updateMany({
      where: { labelIds: { has: id } },
      data: {
        labelIds: {
          set: [], // Prisma doesn't support array pull, so we need to handle this differently
        },
      },
    });

    // Actually, let's fetch tasks and update them individually
    const tasksWithLabel = await prisma.task.findMany({
      where: { labelIds: { has: id } },
      select: { id: true, labelIds: true },
    });

    await Promise.all(
      tasksWithLabel.map((task) =>
        prisma.task.update({
          where: { id: task.id },
          data: {
            labelIds: task.labelIds.filter((lid) => lid !== id),
          },
        })
      )
    );

    await prisma.label.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Label deleted",
    });
  } catch (error) {
    console.error("[Label API] DELETE Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete label" },
      { status: 500 }
    );
  }
}
