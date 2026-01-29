import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

/**
 * GET /api/labels
 * Get labels for a project
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const projectId = searchParams.get("projectId");

    if (!projectId) {
      return NextResponse.json(
        { success: false, message: "projectId is required" },
        { status: 400 }
      );
    }

    const labels = await prisma.label.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: labels,
    });
  } catch (error) {
    console.error("[Labels API] GET Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch labels" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/labels
 * Create a new label
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, color, projectId } = body;

    if (!name || !color || !projectId) {
      return NextResponse.json(
        { success: false, message: "name, color, and projectId are required" },
        { status: 400 }
      );
    }

    const label = await prisma.label.create({
      data: {
        name,
        color,
        projectId,
      },
    });

    return NextResponse.json({
      success: true,
      data: label,
    });
  } catch (error) {
    console.error("[Labels API] POST Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create label" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/labels
 * Delete a label
 */
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "id is required" },
        { status: 400 }
      );
    }

    await prisma.label.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Label deleted",
    });
  } catch (error) {
    console.error("[Labels API] DELETE Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete label" },
      { status: 500 }
    );
  }
}
