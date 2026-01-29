"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export interface StatCardProps {
  /** Icon component from lucide-react */
  icon: LucideIcon;
  /** Icon color class (e.g., "text-green-600") */
  iconColor?: string;
  /** Stat label/title */
  label: string;
  /** Main stat value */
  value: number | string;
  /** Optional subtext below the value */
  subtext?: string;
  /** Show alert styling (red border/background) */
  alert?: boolean;
  /** Custom icon element (overrides icon prop) */
  customIcon?: ReactNode;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Reusable stat card component for dashboards.
 * Displays an icon, label, value, and optional subtext.
 */
export function StatCard({
  icon: Icon,
  iconColor = "text-gray-600",
  label,
  value,
  subtext,
  alert = false,
  customIcon,
  className = "",
}: StatCardProps) {
  return (
    <div
      className={`rounded-xl border bg-white p-4 transition-shadow hover:shadow-md ${
        alert ? "border-red-200 bg-red-50" : "border-gray-200"
      } ${className}`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${
            alert ? "bg-red-100" : "bg-gray-100"
          }`}
        >
          {customIcon || <Icon className={`h-5 w-5 ${iconColor}`} />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-500">{label}</p>
          <p className={`text-2xl font-bold ${alert ? "text-red-700" : "text-gray-900"}`}>{value}</p>
          {subtext && <p className="text-xs text-gray-400">{subtext}</p>}
        </div>
      </div>
    </div>
  );
}

export default StatCard;
