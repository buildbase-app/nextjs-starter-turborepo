import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/tasks/:id/time
 * List all time entries for a task
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;

    const timeEntries = await prisma.timeEntry.findMany({
      where: { taskId },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: timeEntries,
    });
  } catch (error) {
    console.error("[Time Entries API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch time entries" }, { status: 500 });
  }
}

/**
 * POST /api/tasks/:id/time
 * Create a time entry for a task
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;
    const body = await request.json();
    const { minutes, description, date } = body;

    if (typeof minutes !== "number" || minutes <= 0) {
      return NextResponse.json({ success: false, message: "Minutes must be a positive number" }, { status: 400 });
    }

    if (!date) {
      return NextResponse.json({ success: false, message: "Date is required" }, { status: 400 });
    }

    // Verify the task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return NextResponse.json({ success: false, message: "Task not found" }, { status: 404 });
    }

    const timeEntry = await prisma.timeEntry.create({
      data: {
        minutes,
        description: description?.trim() || null,
        date: new Date(date),
        taskId,
        userId: user.id,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    });

    // Update the task's loggedTime
    await prisma.task.update({
      where: { id: taskId },
      data: {
        loggedTime: {
          increment: minutes,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: timeEntry,
    });
  } catch (error) {
    console.error("[Time Entries API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create time entry" }, { status: 500 });
  }
}
