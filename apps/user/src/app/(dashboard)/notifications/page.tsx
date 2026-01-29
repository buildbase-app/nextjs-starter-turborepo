"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  UserPlus,
  AtSign,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { Routes } from "@/data/routes";

interface Notification {
  id: string;
  type: "assigned" | "mentioned" | "commented" | "due_soon" | "overdue";
  title: string;
  message: string;
  link: string | null;
  taskId: string | null;
  projectId: string | null;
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

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

type FilterTab = "all" | "unread";

const notificationIcons: Record<string, React.ReactNode> = {
  assigned: <UserPlus className="h-4 w-4 text-blue-500" />,
  mentioned: <AtSign className="h-4 w-4 text-purple-500" />,
  commented: <MessageSquare className="h-4 w-4 text-green-500" />,
  due_soon: <Clock className="h-4 w-4 text-orange-500" />,
  overdue: <AlertTriangle className="h-4 w-4 text-red-500" />,
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (page: number, tab: FilterTab) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "15",
        ...(tab === "unread" && { unreadOnly: "true" }),
      });

      const res = await fetch(`/api/notifications?${params}`);
      const json = await res.json();

      if (json.success) {
        setNotifications(json.data);
        setPagination(json.pagination);
        setUnreadCount(json.unreadCount);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(currentPage, activeTab);
  }, [currentPage, activeTab, fetchNotifications]);

  const handleTabChange = (tab: FilterTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleMarkAsRead = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: "PUT",
      });
      const json = await res.json();

      if (json.success) {
        setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (json.success) {
        const wasUnread = notifications.find(n => n.id === id)?.read === false;
        setNotifications(prev => prev.filter(n => n.id !== id));
        if (wasUnread) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
        // Refresh to get updated pagination
        fetchNotifications(currentPage, activeTab);
      }
    } catch (error) {
      console.error("Failed to delete notification:", error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    setActionLoading("all");
    try {
      const res = await fetch("/api/notifications/read-all", {
        method: "PUT",
      });
      const json = await res.json();

      if (json.success) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
        // If on unread tab, refresh to show empty state
        if (activeTab === "unread") {
          fetchNotifications(1, "unread");
          setCurrentPage(1);
        }
      }
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getNotificationLink = (notification: Notification): string | null => {
    if (notification.link) return notification.link;
    if (notification.project?.id) return Routes.project(notification.project.id);
    return null;
  };

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="h-6 w-6 text-gray-600" />
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          {unreadCount > 0 && (
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-sm font-medium text-blue-700">
              {unreadCount} unread
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            disabled={actionLoading === "all"}
            className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            Mark all as read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex gap-1 rounded-lg border border-gray-200 bg-gray-100 p-1">
        <button
          onClick={() => handleTabChange("all")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "all" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          All
        </button>
        <button
          onClick={() => handleTabChange("unread")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "unread" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Unread
          {unreadCount > 0 && (
            <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">{unreadCount}</span>
          )}
        </button>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-12">
          <Bell className="mb-4 h-12 w-12 text-gray-300" />
          <p className="text-gray-500">{activeTab === "unread" ? "No unread notifications" : "No notifications yet"}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="divide-y divide-gray-100">
            {notifications.map(notification => {
              const link = getNotificationLink(notification);
              const NotificationContent = (
                <div
                  className={`flex items-start gap-4 p-4 transition-colors ${
                    !notification.read ? "bg-blue-50/50" : ""
                  } ${link ? "hover:bg-gray-50" : ""}`}
                >
                  {/* Icon */}
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-100">
                    {notificationIcons[notification.type] || <Bell className="h-4 w-4 text-gray-500" />}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm ${!notification.read ? "font-semibold" : "font-medium"} text-gray-900`}>
                          {notification.title}
                        </p>
                        <p className="mt-0.5 text-sm text-gray-600">{notification.message}</p>
                        {notification.task && (
                          <p className="mt-1 text-xs text-gray-400">
                            <span className="font-mono">{notification.task.key}</span> • {notification.task.title}
                          </p>
                        )}
                        {notification.project && !notification.task && (
                          <p className="mt-1 text-xs text-gray-400">
                            <span className="font-mono">{notification.project.key}</span> • {notification.project.name}
                          </p>
                        )}
                      </div>
                      <span className="flex-shrink-0 text-xs text-gray-400">{formatDate(notification.createdAt)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-shrink-0 items-center gap-1">
                    {!notification.read && (
                      <button
                        onClick={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleMarkAsRead(notification.id);
                        }}
                        disabled={actionLoading === notification.id}
                        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-green-600 disabled:opacity-50"
                        title="Mark as read"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDelete(notification.id);
                      }}
                      disabled={actionLoading === notification.id}
                      className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600 disabled:opacity-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );

              return link ? (
                <Link key={notification.id} href={link} className="block">
                  {NotificationContent}
                </Link>
              ) : (
                <div key={notification.id}>{NotificationContent}</div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {(pagination.page - 1) * pagination.limit + 1}-
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={pagination.page === 1}
              className="flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <span className="px-2 text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(pagination.totalPages, p + 1))}
              disabled={pagination.page === pagination.totalPages}
              className="flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
