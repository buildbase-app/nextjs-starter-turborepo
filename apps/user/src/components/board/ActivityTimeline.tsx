"use client";

import { PlusCircle, Pencil, ArrowRightLeft, UserPlus, MessageCircle, Clock } from "lucide-react";

/**
 * Activity types matching the Prisma enum
 */
export type ActivityType = "CREATED" | "UPDATED" | "MOVED" | "COMMENTED" | "ASSIGNED";

/**
 * Activity with user information
 */
export interface Activity {
  id: string;
  taskId: string;
  userId: string;
  action: ActivityType;
  field?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  createdAt: string | Date;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
}

interface ActivityTimelineProps {
  activities: Activity[];
  isLoading?: boolean;
}

/**
 * Icon configuration per action type
 */
const actionIcons: Record<ActivityType, { icon: typeof PlusCircle; color: string; bgColor: string }> = {
  CREATED: { icon: PlusCircle, color: "text-green-600", bgColor: "bg-green-100" },
  UPDATED: { icon: Pencil, color: "text-blue-600", bgColor: "bg-blue-100" },
  MOVED: { icon: ArrowRightLeft, color: "text-purple-600", bgColor: "bg-purple-100" },
  ASSIGNED: { icon: UserPlus, color: "text-orange-600", bgColor: "bg-orange-100" },
  COMMENTED: { icon: MessageCircle, color: "text-cyan-600", bgColor: "bg-cyan-100" },
};

/**
 * Format a date as a relative time string (e.g., "2 hours ago")
 */
function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const activityDate = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - activityDate.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "just now";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return diffInMinutes === 1 ? "1 minute ago" : `${diffInMinutes} minutes ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return diffInHours === 1 ? "1 hour ago" : `${diffInHours} hours ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return diffInDays === 1 ? "1 day ago" : `${diffInDays} days ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return diffInWeeks === 1 ? "1 week ago" : `${diffInWeeks} weeks ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return diffInMonths === 1 ? "1 month ago" : `${diffInMonths} months ago`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return diffInYears === 1 ? "1 year ago" : `${diffInYears} years ago`;
}

/**
 * Generate a human-readable description of the activity
 */
function getActionDescription(activity: Activity): string {
  const { action, field, oldValue, newValue } = activity;

  switch (action) {
    case "CREATED":
      return "created this task";
    case "COMMENTED":
      return "added a comment";
    case "ASSIGNED":
      if (newValue && !oldValue) {
        return `assigned to ${newValue}`;
      }
      if (oldValue && !newValue) {
        return `unassigned ${oldValue}`;
      }
      return `reassigned from ${oldValue} to ${newValue}`;
    case "MOVED":
      if (oldValue && newValue) {
        return `moved from ${oldValue} to ${newValue}`;
      }
      return "moved this task";
    case "UPDATED":
      if (field) {
        const fieldLabel = formatFieldName(field);
        if (oldValue && newValue) {
          return `changed ${fieldLabel} from "${oldValue}" to "${newValue}"`;
        }
        if (newValue) {
          return `set ${fieldLabel} to "${newValue}"`;
        }
        if (oldValue) {
          return `cleared ${fieldLabel}`;
        }
        return `updated ${fieldLabel}`;
      }
      return "updated this task";
    default:
      return "made a change";
  }
}

/**
 * Format a field name for display (e.g., "dueDate" -> "due date")
 */
function formatFieldName(field: string): string {
  // Handle common field names
  const fieldMap: Record<string, string> = {
    title: "title",
    description: "description",
    status: "status",
    priority: "priority",
    type: "type",
    dueDate: "due date",
    assigneeId: "assignee",
    sprintId: "sprint",
    estimatedTime: "estimated time",
    labelIds: "labels",
  };

  return (
    fieldMap[field] ||
    field
      .replace(/([A-Z])/g, " $1")
      .toLowerCase()
      .trim()
  );
}

/**
 * Get user display name (name or email fallback)
 */
function getUserDisplayName(user: Activity["user"]): string {
  if (user.name) return user.name;
  const emailPart = user.email.split("@")[0];
  return emailPart ?? user.email;
}

/**
 * Get user initials for avatar
 */
function getUserInitials(user: Activity["user"]): string {
  const name = user.name ?? user.email;
  const parts = name.split(/[\s@]+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? "";
    const second = parts[1]?.[0] ?? "";
    return (first + second).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * ActivityTimeline - Displays a chronological list of task activities
 *
 * Shows activities with:
 * - User avatar and name
 * - Action-specific icon
 * - Human-readable action description
 * - Relative timestamp
 */
export function ActivityTimeline({ activities, isLoading }: ActivityTimelineProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="flex animate-pulse gap-3">
            <div className="h-8 w-8 rounded-full bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 rounded bg-gray-200" />
              <div className="h-3 w-1/4 rounded bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-gray-500">
        <Clock className="mb-2 h-8 w-8 text-gray-300" />
        <p className="text-sm">No activity yet</p>
      </div>
    );
  }

  // Sort activities by createdAt (newest first)
  const sortedActivities = [...activities].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="relative">
      {/* Timeline line */}
      <div className="absolute left-4 top-0 h-full w-0.5 bg-gray-200" aria-hidden="true" />

      <ul className="space-y-4">
        {sortedActivities.map((activity, index) => {
          const { icon: ActionIcon, color, bgColor } = actionIcons[activity.action] || actionIcons.UPDATED;
          const isLast = index === sortedActivities.length - 1;

          return (
            <li key={activity.id} className="relative flex gap-3 pl-0">
              {/* Icon bubble */}
              <div
                className={`relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${bgColor} ring-4 ring-white`}
              >
                <ActionIcon className={`h-4 w-4 ${color}`} />
              </div>

              {/* Content */}
              <div className={`min-w-0 flex-1 ${isLast ? "" : "pb-4"}`}>
                <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  {/* User avatar (small) */}
                  {activity.user.image ? (
                    <img
                      src={activity.user.image}
                      alt={getUserDisplayName(activity.user)}
                      className="inline-block h-5 w-5 rounded-full"
                    />
                  ) : (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-[10px] font-medium text-white">
                      {getUserInitials(activity.user)}
                    </span>
                  )}

                  {/* User name */}
                  <span className="font-medium text-gray-900">{getUserDisplayName(activity.user)}</span>

                  {/* Action description */}
                  <span className="text-gray-600">{getActionDescription(activity)}</span>
                </div>

                {/* Timestamp */}
                <p className="mt-0.5 text-xs text-gray-400" title={new Date(activity.createdAt).toLocaleString()}>
                  {formatRelativeTime(activity.createdAt)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
