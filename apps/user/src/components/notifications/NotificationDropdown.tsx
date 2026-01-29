"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  X,
  UserPlus,
  AtSign,
  MessageSquare,
  Clock,
  AlertTriangle,
  Loader2,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

// Notification types matching the Prisma schema
type NotificationType = "assigned" | "mentioned" | "commented" | "due_soon" | "overdue";

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
  task?: {
    id: string;
    key: string;
    title: string;
  } | null;
  project?: {
    id: string;
    name: string;
    key: string;
  } | null;
}

interface NotificationDropdownProps {
  onNotificationClick?: (notificationId: string) => void;
  onClose?: () => void;
  onUnreadCountChange?: (count: number) => void;
}

// Icons by notification type
const notificationIcons: Record<NotificationType, React.ComponentType<{ className?: string }>> = {
  assigned: UserPlus,
  mentioned: AtSign,
  commented: MessageSquare,
  due_soon: Clock,
  overdue: AlertTriangle,
};

// Colors by notification type
const notificationColors: Record<NotificationType, string> = {
  assigned: "text-blue-500 bg-blue-50",
  mentioned: "text-purple-500 bg-purple-50",
  commented: "text-green-500 bg-green-50",
  due_soon: "text-amber-500 bg-amber-50",
  overdue: "text-red-500 bg-red-50",
};

// Format time ago
function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "just now";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays}d ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks}w ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths}mo ago`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears}y ago`;
}

export function NotificationDropdown({ onNotificationClick, onClose, onUnreadCountChange }: NotificationDropdownProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch recent notifications
  const fetchNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch("/api/notifications?limit=10");
      const data = await response.json();

      if (data.success) {
        setNotifications(data.data);
        onUnreadCountChange?.(data.unreadCount);
      } else {
        setError(data.message || "Failed to fetch notifications");
      }
    } catch (err) {
      setError("Failed to load notifications");
      console.error("[NotificationDropdown] Fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Mark single notification as read and navigate
  const handleNotificationClick = async (notification: Notification) => {
    // Call parent callback
    onNotificationClick?.(notification.id);

    // Mark as read if not already
    if (!notification.read) {
      try {
        await fetch(`/api/notifications/${notification.id}`, {
          method: "PUT",
        });
        // Update local state
        setNotifications(prev => prev.map(n => (n.id === notification.id ? { ...n, read: true } : n)));
        // Update unread count
        const unreadCount = notifications.filter(n => !n.read && n.id !== notification.id).length;
        onUnreadCountChange?.(unreadCount);
      } catch (err) {
        console.error("[NotificationDropdown] Mark read error:", err);
      }
    }

    // Navigate to link if available
    if (notification.link) {
      router.push(notification.link);
      onClose?.();
    }
  };

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      setIsMarkingAllRead(true);
      const response = await fetch("/api/notifications/read-all", {
        method: "PUT",
      });
      const data = await response.json();

      if (data.success) {
        // Update local state to mark all as read
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        onUnreadCountChange?.(0);
      }
    } catch (err) {
      console.error("[NotificationDropdown] Mark all read error:", err);
    } finally {
      setIsMarkingAllRead(false);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="absolute right-0 top-full z-50 mt-2 w-96 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
          {unreadCount > 0 && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
              {unreadCount} new
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
          aria-label="Close notifications"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Notification List */}
      <div className="max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <AlertTriangle className="mb-2 h-8 w-8 text-red-300" />
            <p className="text-sm">{error}</p>
            <button type="button" onClick={fetchNotifications} className="mt-2 text-xs text-blue-600 hover:underline">
              Try again
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <Bell className="mb-2 h-8 w-8 text-gray-300" />
            <p className="text-sm">No notifications yet</p>
            <p className="mt-1 text-xs text-gray-400">You&apos;re all caught up!</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {notifications.map(notification => {
              const IconComponent = notificationIcons[notification.type] || Bell;
              const colorClass = notificationColors[notification.type] || "text-gray-500 bg-gray-50";

              return (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                      !notification.read ? "bg-blue-50/50" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Icon by type */}
                      <div className={`mt-0.5 flex-shrink-0 rounded-full p-2 ${colorClass}`}>
                        <IconComponent className="h-4 w-4" />
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-sm ${!notification.read ? "font-semibold" : "font-medium"} text-gray-900`}
                          >
                            {notification.title}
                          </p>
                          {!notification.read && (
                            <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-blue-500" />
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-gray-600">{notification.message}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-xs text-gray-400">{formatTimeAgo(notification.createdAt)}</span>
                          {notification.link && <ExternalLink className="h-3 w-3 text-gray-400" />}
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-100 bg-gray-50 px-4 py-2">
        <div className="flex items-center justify-between">
          {/* Mark all read button */}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isMarkingAllRead}
              className="flex items-center gap-1 rounded px-2 py-1.5 text-sm text-blue-600 hover:bg-blue-50 disabled:opacity-50"
            >
              {isMarkingAllRead ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Mark all read
            </button>
          )}
          {unreadCount === 0 && <div />}

          {/* View all link */}
          <Link
            href="/notifications"
            onClick={onClose}
            className="flex items-center gap-1 rounded px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-200 hover:text-gray-900"
          >
            View all
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
