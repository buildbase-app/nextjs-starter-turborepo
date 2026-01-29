import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read for the current user
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await getServerUser();
    if (!user?.id) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const result = await prisma.notification.updateMany({
      where: {
        userId: user.id,
        read: false,
      },
      data: { read: true },
    });

    return NextResponse.json({
      success: true,
      message: `Marked ${result.count} notifications as read`,
      count: result.count,
    });
  } catch (error) {
    console.error("[Notifications API] PUT read-all Error:", error);
    return NextResponse.json({ success: false, message: "Failed to mark notifications as read" }, { status: 500 });
  }
}
