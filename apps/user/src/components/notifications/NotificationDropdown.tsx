"use client";

import { Bell, Check, X } from "lucide-react";

interface NotificationDropdownProps {
  onNotificationClick?: (notificationId: string) => void;
  onClose?: () => void;
}

export function NotificationDropdown({ onNotificationClick, onClose }: NotificationDropdownProps) {
  // Placeholder notifications - will be replaced with real data
  const notifications: Array<{
    id: string;
    title: string;
    message: string;
    read: boolean;
    createdAt: Date;
  }> = [];

  return (
    <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3">
        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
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
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <Bell className="mb-2 h-8 w-8 text-gray-300" />
            <p className="text-sm">No notifications yet</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {notifications.map(notification => (
              <li key={notification.id}>
                <button
                  type="button"
                  onClick={() => onNotificationClick?.(notification.id)}
                  className={`w-full px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                    !notification.read ? "bg-blue-50" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <p className={`text-sm ${!notification.read ? "font-semibold" : "font-medium"} text-gray-900`}>
                        {notification.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-gray-600">{notification.message}</p>
                      <p className="mt-1 text-xs text-gray-400">{notification.createdAt.toLocaleDateString()}</p>
                    </div>
                    {!notification.read && <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-blue-500" />}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-2">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-1 rounded py-1.5 text-sm text-blue-600 hover:bg-blue-50"
          >
            <Check className="h-4 w-4" />
            Mark all as read
          </button>
        </div>
      )}
    </div>
  );
}
