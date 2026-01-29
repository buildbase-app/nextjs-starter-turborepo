import { prisma, ActivityType } from "../index";

/**
 * Log an activity for a task
 *
 * @param taskId - The task ID
 * @param userId - The user ID who performed the action
 * @param action - The type of activity (CREATED, UPDATED, MOVED, ASSIGNED, COMMENTED)
 * @param field - Optional field that was changed (for updates)
 * @param oldValue - Optional previous value
 * @param newValue - Optional new value
 */
export async function logActivity(
  taskId: string,
  userId: string,
  action: ActivityType,
  field?: string | null,
  oldValue?: string | null,
  newValue?: string | null
) {
  try {
    const activity = await prisma.activity.create({
      data: {
        taskId,
        userId,
        action,
        field: field ?? null,
        oldValue: oldValue ?? null,
        newValue: newValue ?? null,
      },
    });
    return { success: true, activity };
  } catch (error) {
    console.error("[logActivity] Error:", error);
    return { success: false, error: "Failed to log activity" };
  }
}
