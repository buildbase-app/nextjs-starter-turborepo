"use client";

import { PlusCircle, Pencil, ArrowRightLeft, UserPlus, MessageCircle, Clock, ExternalLink } from "lucide-react";
import Link from "next/link";

/**
 * Activity types matching the Prisma enum
 */
export type ActivityType = "CREATED" | "UPDATED" | "MOVED" | "COMMENTED" | "ASSIGNED";

/**
 * Activity with user and task information for project dashboard
 */
export interface ProjectActivity {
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
  task: {
    id: string;
    key: string;
    title: string;
  };
}

interface RecentActivityFeedProps {
  activities: ProjectActivity[];
  isLoading?: boolean;
  projectId: string;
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
function getActionDescription(activity: ProjectActivity): string {
  const { action, field, oldValue, newValue } = activity;

  switch (action) {
    case "CREATED":
      return "created";
    case "COMMENTED":
      return "commented on";
    case "ASSIGNED":
      if (newValue && !oldValue) {
        return `assigned`;
      }
      if (oldValue && !newValue) {
        return `unassigned`;
      }
      return `reassigned`;
    case "MOVED":
      if (oldValue && newValue) {
        return `moved`;
      }
      return "moved";
    case "UPDATED":
      if (field) {
        return `updated`;
      }
      return "updated";
    default:
      return "updated";
  }
}

/**
 * Get additional context for the activity (e.g., "from Todo to Done")
 */
function getActionContext(activity: ProjectActivity): string | null {
  const { action, field, oldValue, newValue } = activity;

  switch (action) {
    case "ASSIGNED":
      if (newValue && !oldValue) {
        return `to ${newValue}`;
      }
      if (oldValue && !newValue) {
        return `from ${oldValue}`;
      }
      return `from ${oldValue} to ${newValue}`;
    case "MOVED":
      if (oldValue && newValue) {
        return `from ${oldValue} to ${newValue}`;
      }
      return null;
    case "UPDATED":
      if (field) {
        const fieldLabel = formatFieldName(field);
        if (oldValue && newValue) {
          return `${fieldLabel}: ${oldValue} → ${newValue}`;
        }
        if (newValue) {
          return `set ${fieldLabel}`;
        }
        return `updated ${fieldLabel}`;
      }
      return null;
    default:
      return null;
  }
}

/**
 * Format a field name for display
 */
function formatFieldName(field: string): string {
  const fieldMap: Record<string, string> = {
    title: "title",
    description: "description",
    status: "status",
    priority: "priority",
    type: "type",
    dueDate: "due date",
    assigneeId: "assignee",
    sprintId: "sprint",
    estimatedTime: "estimate",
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
 * Get user display name
 */
function getUserDisplayName(user: ProjectActivity["user"]): string {
  if (user.name) return user.name;
  const emailPart = user.email.split("@")[0];
  return emailPart ?? user.email;
}

/**
 * Get user initials for avatar
 */
function getUserInitials(user: ProjectActivity["user"]): string {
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
 * RecentActivityFeed - Shows recent project activities with task context
 *
 * Displays activities with:
 * - User avatar and name
 * - Action description with task link
 * - Additional context (e.g., status change details)
 * - Relative timestamp
 */
export function RecentActivityFeed({ activities, isLoading, projectId }: RecentActivityFeedProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-4 py-3">
          <h3 className="font-semibold text-gray-900">Recent Activity</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="flex animate-pulse gap-3 p-4">
              <div className="h-8 w-8 rounded-full bg-gray-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-gray-200" />
                <div className="h-3 w-1/4 rounded bg-gray-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-4 py-3">
          <h3 className="font-semibold text-gray-900">Recent Activity</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-12 text-gray-500">
          <Clock className="mb-2 h-10 w-10 text-gray-300" />
          <p className="text-sm">No recent activity</p>
          <p className="text-xs text-gray-400">Activity will appear here as work progresses</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <h3 className="font-semibold text-gray-900">Recent Activity</h3>
      </div>
      <ul className="divide-y divide-gray-100">
        {activities.map(activity => {
          const { icon: ActionIcon, color, bgColor } = actionIcons[activity.action] || actionIcons.UPDATED;
          const context = getActionContext(activity);

          return (
            <li key={activity.id} className="group flex gap-3 p-4 transition-colors hover:bg-gray-50">
              {/* Action Icon */}
              <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${bgColor}`}>
                <ActionIcon className={`h-4 w-4 ${color}`} />
              </div>

              {/* Content */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-1 text-sm">
                  {/* User */}
                  <span className="font-medium text-gray-900">{getUserDisplayName(activity.user)}</span>

                  {/* Action */}
                  <span className="text-gray-600">{getActionDescription(activity)}</span>

                  {/* Task link */}
                  <Link
                    href={`/projects/${projectId}?task=${activity.task.id}`}
                    className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    <span className="font-mono text-xs text-gray-500">{activity.task.key}</span>
                    <span className="max-w-[200px] truncate">{activity.task.title}</span>
                  </Link>
                </div>

                {/* Context (e.g., "from Todo to In Progress") */}
                {context && <p className="mt-0.5 text-xs text-gray-500">{context}</p>}

                {/* Timestamp */}
                <p className="mt-1 text-xs text-gray-400" title={new Date(activity.createdAt).toLocaleString()}>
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

export default RecentActivityFeed;
