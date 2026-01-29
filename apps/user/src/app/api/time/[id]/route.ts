import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/time/:id
 * Update a time entry (only the user who created it can edit)
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { minutes, description, date } = body;

    // Check if the time entry exists
    const existingEntry = await prisma.timeEntry.findUnique({
      where: { id },
    });

    if (!existingEntry) {
      return NextResponse.json({ success: false, message: "Time entry not found" }, { status: 404 });
    }

    if (existingEntry.userId !== user.id) {
      return NextResponse.json({ success: false, message: "You can only edit your own time entries" }, { status: 403 });
    }

    // Validate minutes if provided
    if (minutes !== undefined && (typeof minutes !== "number" || minutes <= 0)) {
      return NextResponse.json({ success: false, message: "Minutes must be a positive number" }, { status: 400 });
    }

    // Calculate the difference in minutes for updating task's loggedTime
    const minutesDiff = minutes !== undefined ? minutes - existingEntry.minutes : 0;

    const updateData: { minutes?: number; description?: string | null; date?: Date } = {};
    if (minutes !== undefined) updateData.minutes = minutes;
    if (description !== undefined) updateData.description = description?.trim() || null;
    if (date !== undefined) updateData.date = new Date(date);

    const timeEntry = await prisma.timeEntry.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    });

    // Update the task's loggedTime if minutes changed
    if (minutesDiff !== 0) {
      await prisma.task.update({
        where: { id: existingEntry.taskId },
        data: {
          loggedTime: {
            increment: minutesDiff,
          },
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: timeEntry,
    });
  } catch (error) {
    console.error("[Time Entry API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update time entry" }, { status: 500 });
  }
}

/**
 * DELETE /api/time/:id
 * Delete a time entry (only the user who created it can delete)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Check if the time entry exists
    const existingEntry = await prisma.timeEntry.findUnique({
      where: { id },
    });

    if (!existingEntry) {
      return NextResponse.json({ success: false, message: "Time entry not found" }, { status: 404 });
    }

    if (existingEntry.userId !== user.id) {
      return NextResponse.json(
        { success: false, message: "You can only delete your own time entries" },
        { status: 403 }
      );
    }

    await prisma.timeEntry.delete({
      where: { id },
    });

    // Update the task's loggedTime
    await prisma.task.update({
      where: { id: existingEntry.taskId },
      data: {
        loggedTime: {
          decrement: existingEntry.minutes,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Time entry deleted",
    });
  } catch (error) {
    console.error("[Time Entry API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete time entry" }, { status: 500 });
  }
}
