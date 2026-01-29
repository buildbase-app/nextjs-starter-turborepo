import { NextRequest, NextResponse } from "next/server";
import { prisma, createNotification, parseMentions, NotificationType } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/tasks/:id/comments
 * List all comments for a task
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;

    const comments = await prisma.comment.findMany({
      where: { taskId },
      include: {
        author: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: comments,
    });
  } catch (error) {
    console.error("[Comments API] GET Error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch comments" }, { status: 500 });
  }
}

/**
 * POST /api/tasks/:id/comments
 * Add a comment to a task
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content?.trim()) {
      return NextResponse.json({ success: false, message: "Comment content is required" }, { status: 400 });
    }

    // Get task details for notifications
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: {
        key: true,
        title: true,
        reporterId: true,
        assigneeId: true,
        column: {
          select: {
            board: {
              select: {
                projectId: true,
                project: { select: { workspaceId: true } },
              },
            },
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ success: false, message: "Task not found" }, { status: 404 });
    }

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        taskId,
        authorId: user.id,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    });

    const projectId = task.column.board.projectId;
    const workspaceId = task.column.board.project.workspaceId;
    const notifiedUsers = new Set<string>();

    // 1. Notify mentioned users (@username)
    const mentionedUserIds = await parseMentions(content, workspaceId);
    for (const mentionedUserId of mentionedUserIds) {
      // Don't notify the commenter about their own mention
      if (mentionedUserId !== user.id) {
        notifiedUsers.add(mentionedUserId);
        await createNotification(
          mentionedUserId,
          NotificationType.mentioned,
          `You were mentioned in ${task.key}`,
          `${user.name || "Someone"} mentioned you in a comment on "${task.title}"`,
          `/tasks/${taskId}`,
          taskId,
          projectId
        );
      }
    }

    // 2. Notify task reporter if different from commenter and not already notified
    if (task.reporterId && task.reporterId !== user.id && !notifiedUsers.has(task.reporterId)) {
      notifiedUsers.add(task.reporterId);
      await createNotification(
        task.reporterId,
        NotificationType.commented,
        `New comment on ${task.key}`,
        `${user.name || "Someone"} commented on "${task.title}"`,
        `/tasks/${taskId}`,
        taskId,
        projectId
      );
    }

    // 3. Notify task assignee if different from commenter and not already notified
    if (task.assigneeId && task.assigneeId !== user.id && !notifiedUsers.has(task.assigneeId)) {
      await createNotification(
        task.assigneeId,
        NotificationType.commented,
        `New comment on ${task.key}`,
        `${user.name || "Someone"} commented on "${task.title}"`,
        `/tasks/${taskId}`,
        taskId,
        projectId
      );
    }

    return NextResponse.json({
      success: true,
      data: comment,
    });
  } catch (error) {
    console.error("[Comments API] POST Error:", error);
    return NextResponse.json({ success: false, message: "Failed to create comment" }, { status: 500 });
  }
}
