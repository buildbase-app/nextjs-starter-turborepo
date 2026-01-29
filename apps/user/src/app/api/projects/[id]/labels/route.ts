import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/projects/:id/labels
 * List all labels for a project
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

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
    return NextResponse.json({ success: false, message: "Failed to fetch labels" }, { status: 500 });
  }
}

/**
 * POST /api/projects/:id/labels
 * Create a new label
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;
    const body = await request.json();
    const { name, color } = body;

    if (!name || !color) {
      return NextResponse.json({ success: false, message: "Name and color are required" }, { status: 400 });
    }

    // Check for duplicate name
    const existing = await prisma.label.findFirst({
      where: { projectId, name },
    });

    if (existing) {
      return NextResponse.json({ success: false, message: "Label with this name already exists" }, { status: 400 });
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
    return NextResponse.json({ success: false, message: "Failed to create label" }, { status: 500 });
  }
}
