"use client";

import { useState, useEffect, useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@cms/ui/components/ui/card";

// Status colors matching common task management conventions
const STATUS_COLORS: Record<string, string> = {
  todo: "#6b7280", // gray
  "in-progress": "#3b82f6", // blue
  review: "#f59e0b", // amber
  done: "#22c55e", // green
  blocked: "#ef4444", // red
  // Fallback colors for unknown statuses
  default: "#9ca3af",
};

// Priority colors
const PRIORITY_COLORS: Record<string, string> = {
  urgent: "#dc2626", // red
  high: "#f97316", // orange
  medium: "#eab308", // yellow
  low: "#22c55e", // green
  none: "#9ca3af", // gray
  default: "#9ca3af",
};

// Assignee chart colors (cycle through)
const ASSIGNEE_COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

export interface TaskByStatus {
  status: string;
  count: number;
}

export interface TaskByPriority {
  priority: string;
  count: number;
}

export interface TaskByAssignee {
  assignee: string;
  assigneeId?: string;
  count: number;
}

export interface TaskChartData {
  byStatus: TaskByStatus[];
  byPriority: TaskByPriority[];
  byAssignee: TaskByAssignee[];
}

export interface TaskChartProps {
  /** Project ID to fetch chart data for */
  projectId: string;
  /** Optional pre-loaded chart data (skip fetch if provided) */
  data?: TaskChartData;
  /** Additional CSS classes for the container */
  className?: string;
  /** Chart layout: 'grid' (default) or 'vertical' */
  layout?: "grid" | "vertical";
}

/**
 * Task charts component showing task distribution by status, priority, and assignee.
 */
export function TaskChart({ projectId, data: propData, className = "", layout = "grid" }: TaskChartProps) {
  const [data, setData] = useState<TaskChartData | null>(propData || null);
  const [loading, setLoading] = useState(!propData);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (propData) {
      setData(propData);
      return;
    }

    const fetchChartData = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/projects/${projectId}/chart-data`);
        const result = await res.json();

        if (result.success) {
          setData(result.data);
        } else {
          setError(result.error || "Failed to fetch chart data");
        }
      } catch (err) {
        console.error("Failed to fetch chart data:", err);
        setError("Failed to load chart data");
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();
  }, [projectId, propData]);

  // Format status labels for display
  const formatLabel = (label: string): string => {
    return label
      .split("-")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // Prepare pie chart data with colors
  const statusChartData = useMemo(() => {
    if (!data?.byStatus) return [];
    return data.byStatus.map(item => ({
      name: formatLabel(item.status),
      value: item.count,
      color: STATUS_COLORS[item.status.toLowerCase()] || STATUS_COLORS.default,
    }));
  }, [data?.byStatus]);

  // Prepare priority bar chart data
  const priorityChartData = useMemo(() => {
    if (!data?.byPriority) return [];
    return data.byPriority.map(item => ({
      name: formatLabel(item.priority),
      count: item.count,
      color: PRIORITY_COLORS[item.priority.toLowerCase()] || PRIORITY_COLORS.default,
    }));
  }, [data?.byPriority]);

  // Prepare assignee horizontal bar chart data
  const assigneeChartData = useMemo(() => {
    if (!data?.byAssignee) return [];
    return data.byAssignee.map((item, index) => ({
      name: item.assignee || "Unassigned",
      count: item.count,
      color: ASSIGNEE_COLORS[index % ASSIGNEE_COLORS.length],
    }));
  }, [data?.byAssignee]);

  // Calculate total for pie chart center label
  const totalTasks = useMemo(() => {
    return statusChartData.reduce((sum, item) => sum + item.value, 0);
  }, [statusChartData]);

  if (loading) {
    return (
      <div className={`grid gap-4 ${layout === "grid" ? "lg:grid-cols-3" : ""} ${className}`}>
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="h-80">
            <CardHeader>
              <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
            </CardHeader>
            <CardContent>
              <div className="h-48 animate-pulse rounded bg-gray-100" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={`rounded-xl border border-red-200 bg-red-50 p-4 text-center text-red-600 ${className}`}>
        {error || "No chart data available"}
      </div>
    );
  }

  const hasData = statusChartData.length > 0 || priorityChartData.length > 0 || assigneeChartData.length > 0;

  if (!hasData) {
    return (
      <div className={`rounded-xl border border-gray-200 bg-gray-50 p-8 text-center text-gray-500 ${className}`}>
        No task data to display. Create some tasks to see charts.
      </div>
    );
  }

  return (
    <div className={`grid gap-4 ${layout === "grid" ? "lg:grid-cols-3" : ""} ${className}`}>
      {/* Status Donut Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Tasks by Status</CardTitle>
          <CardDescription>Distribution across workflow stages</CardDescription>
        </CardHeader>
        <CardContent>
          {statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ percent }) => (percent && percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : "")}
                  labelLine={false}
                >
                  {statusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={value => [value, "Tasks"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Legend
                  layout="horizontal"
                  verticalAlign="bottom"
                  align="center"
                  wrapperStyle={{ paddingTop: "10px" }}
                />
                {/* Center label showing total */}
                <text
                  x="50%"
                  y="50%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-gray-900 text-2xl font-bold"
                >
                  {totalTasks}
                </text>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-48 items-center justify-center text-gray-400">No status data</div>
          )}
        </CardContent>
      </Card>

      {/* Priority Bar Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Tasks by Priority</CardTitle>
          <CardDescription>Task urgency breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          {priorityChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={priorityChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} tickLine={false} axisLine={{ stroke: "#e5e7eb" }} />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#e5e7eb" }}
                />
                <Tooltip
                  formatter={value => [value, "Tasks"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {priorityChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-48 items-center justify-center text-gray-400">No priority data</div>
          )}
        </CardContent>
      </Card>

      {/* Assignee Horizontal Bar Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Tasks by Assignee</CardTitle>
          <CardDescription>Workload distribution</CardDescription>
        </CardHeader>
        <CardContent>
          {assigneeChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={assigneeChartData} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#e5e7eb" }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={80}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#e5e7eb" }}
                />
                <Tooltip
                  formatter={value => [value, "Tasks"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {assigneeChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-48 items-center justify-center text-gray-400">No assignee data</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default TaskChart;
