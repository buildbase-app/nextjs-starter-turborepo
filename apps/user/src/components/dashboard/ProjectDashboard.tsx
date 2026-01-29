"use client";

import { useState, useEffect } from "react";
import { CheckCircle2, ListTodo, AlertCircle, Clock } from "lucide-react";
import { StatCard } from "./StatCard";

export interface ProjectStats {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  dueSoonTasks: number;
}

export interface ProjectDashboardProps {
  /** Project ID to fetch stats for */
  projectId: string;
  /** Optional pre-loaded stats (skip fetch if provided) */
  stats?: ProjectStats;
  /** Number of days to consider as "due soon" (default: 7) */
  dueSoonDays?: number;
  /** Additional CSS classes for the container */
  className?: string;
}

/**
 * Project dashboard component showing key task statistics.
 * Displays stat cards for: Total Tasks, Completed, Overdue, Due Soon
 */
export function ProjectDashboard({
  projectId,
  stats: propStats,
  dueSoonDays = 7,
  className = "",
}: ProjectDashboardProps) {
  const [stats, setStats] = useState<ProjectStats | null>(propStats || null);
  const [loading, setLoading] = useState(!propStats);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (propStats) {
      setStats(propStats);
      return;
    }

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/projects/${projectId}/stats?dueSoonDays=${dueSoonDays}`);
        const data = await res.json();

        if (data.success) {
          setStats(data.data);
        } else {
          setError(data.error || "Failed to fetch stats");
        }
      } catch (err) {
        console.error("Failed to fetch project stats:", err);
        setError("Failed to load dashboard stats");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [projectId, propStats, dueSoonDays]);

  if (loading) {
    return (
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 ${className}`}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-gray-200 bg-gray-100" />
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className={`rounded-xl border border-red-200 bg-red-50 p-4 text-center text-red-600 ${className}`}>
        {error || "No stats available"}
      </div>
    );
  }

  const completionRate = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

  return (
    <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 ${className}`}>
      <StatCard
        icon={ListTodo}
        iconColor="text-blue-600"
        label="Total Tasks"
        value={stats.totalTasks}
        subtext="in this project"
      />
      <StatCard
        icon={CheckCircle2}
        iconColor="text-green-600"
        label="Completed"
        value={stats.completedTasks}
        subtext={`${completionRate}% completion rate`}
      />
      <StatCard
        icon={AlertCircle}
        iconColor="text-red-600"
        label="Overdue"
        value={stats.overdueTasks}
        subtext="need attention"
        alert={stats.overdueTasks > 0}
      />
      <StatCard
        icon={Clock}
        iconColor="text-orange-600"
        label="Due Soon"
        value={stats.dueSoonTasks}
        subtext={`within ${dueSoonDays} days`}
        alert={stats.dueSoonTasks > 5}
      />
    </div>
  );
}

export default ProjectDashboard;
