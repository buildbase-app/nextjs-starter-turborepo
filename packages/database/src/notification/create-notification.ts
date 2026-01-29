import { prisma, NotificationType } from "../index";

/**
 * Create a notification for a user
 *
 * @param userId - The user ID to notify
 * @param type - The notification type (assigned, mentioned, commented, due_soon, overdue)
 * @param title - Notification title
 * @param message - Notification message/body
 * @param link - Optional link to navigate to
 * @param taskId - Optional related task ID
 * @param projectId - Optional related project ID
 */
export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  link?: string,
  taskId?: string,
  projectId?: string
) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        link: link ?? null,
        taskId: taskId ?? null,
        projectId: projectId ?? null,
      },
    });
    return { success: true, notification };
  } catch (error) {
    console.error("[createNotification] Error:", error);
    return { success: false, error: "Failed to create notification" };
  }
}

/**
 * Parse @mentions from text and return matching user IDs
 * Looks for @username patterns and finds users by name (case-insensitive)
 *
 * @param content - Text content to parse for mentions
 * @param workspaceId - Workspace ID to search users in
 * @returns Array of user IDs that were mentioned
 */
export async function parseMentions(content: string, workspaceId: string): Promise<string[]> {
  // Match @username patterns (alphanumeric and dots, at least 2 chars)
  const mentionPattern = /@([a-zA-Z0-9_.]+)/g;
  const matches = content.matchAll(mentionPattern);
  const usernames = [...matches].map(m => m[1]);

  if (usernames.length === 0) {
    return [];
  }

  // Find users by name in the workspace (case-insensitive partial match)
  const users = await prisma.user.findMany({
    where: {
      AND: [
        {
          workspaces: {
            some: { workspaceId },
          },
        },
        {
          OR: usernames.map(username => ({
            name: {
              contains: username,
              mode: "insensitive" as const,
            },
          })),
        },
      ],
    },
    select: { id: true },
  });

  return users.map(u => u.id);
}
