"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Users,
  TrendingUp,
  AlertCircle,
  Calendar,
} from "lucide-react";

interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueCount: number;
  totalPoints: number;
  completedPoints: number;
  members: number;
  tasksByType: Record<string, number>;
  tasksByPriority: Record<string, number>;
  recentActivity: Activity[];
  upcomingDueDates: Task[];
}

interface Task {
  id: string;
  key: string;
  title: string;
  dueDate: string;
  priority: string;
  assignee?: { name: string } | null;
}

interface Activity {
  id: string;
  type: string;
  taskKey: string;
  taskTitle: string;
  user: string;
  timestamp: string;
}

export default function DashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [projectName, setProjectName] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, [id]);

  const fetchDashboardData = async () => {
    try {
      // Fetch project
      const projectRes = await fetch(`/api/projects/${id}`);
      const projectData = await projectRes.json();
      
      if (projectData.success) {
        setProjectName(projectData.data.name);
        
        // Calculate stats from project data
        const allTasks: any[] = [];
        projectData.data.boards.forEach((board: any) => {
          board.columns.forEach((column: any) => {
            allTasks.push(...column.tasks);
          });
        });

        const now = new Date();
        const stats: DashboardStats = {
          totalTasks: allTasks.length,
          completedTasks: allTasks.filter((t) => t.status === "DONE").length,
          inProgressTasks: allTasks.filter((t) => t.status === "IN_PROGRESS").length,
          overdueCount: allTasks.filter(
            (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== "DONE"
          ).length,
          totalPoints: allTasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0),
          completedPoints: allTasks
            .filter((t) => t.status === "DONE")
            .reduce((sum, t) => sum + (t.storyPoints || 0), 0),
          members: projectData.data.members.length,
          tasksByType: allTasks.reduce((acc, t) => {
            acc[t.type] = (acc[t.type] || 0) + 1;
            return acc;
          }, {}),
          tasksByPriority: allTasks.reduce((acc, t) => {
            acc[t.priority] = (acc[t.priority] || 0) + 1;
            return acc;
          }, {}),
          recentActivity: [], // Would come from activity log
          upcomingDueDates: allTasks
            .filter((t) => t.dueDate && new Date(t.dueDate) > now && t.status !== "DONE")
            .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
            .slice(0, 5),
        };
        setStats(stats);
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const completionRate = stats?.totalTasks
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <Link
              href={`/projects/${id}`}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg mr-4"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Dashboard</h1>
              <p className="text-sm text-gray-500">{projectName}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={<CheckCircle className="w-6 h-6 text-green-500" />}
            label="Completed"
            value={stats?.completedTasks || 0}
            subtext={`of ${stats?.totalTasks || 0} tasks`}
            color="green"
          />
          <StatCard
            icon={<Clock className="w-6 h-6 text-blue-500" />}
            label="In Progress"
            value={stats?.inProgressTasks || 0}
            subtext="active tasks"
            color="blue"
          />
          <StatCard
            icon={<AlertCircle className="w-6 h-6 text-red-500" />}
            label="Overdue"
            value={stats?.overdueCount || 0}
            subtext="need attention"
            color="red"
          />
          <StatCard
            icon={<Users className="w-6 h-6 text-purple-500" />}
            label="Team"
            value={stats?.members || 0}
            subtext="members"
            color="purple"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Progress Overview */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Progress Overview</h2>
            
            {/* Overall Progress */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Overall Completion</span>
                <span className="text-sm font-bold text-gray-900">{completionRate}%</span>
              </div>
              <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-4 bg-gradient-to-r from-blue-500 to-green-500 rounded-full transition-all"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>{stats?.completedTasks} done</span>
                <span>{(stats?.totalTasks || 0) - (stats?.completedTasks || 0)} remaining</span>
              </div>
            </div>

            {/* Story Points */}
            {(stats?.totalPoints || 0) > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Story Points</span>
                  <span className="text-sm font-bold text-gray-900">
                    {stats?.completedPoints} / {stats?.totalPoints}
                  </span>
                </div>
                <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all"
                    style={{
                      width: `${
                        stats?.totalPoints
                          ? Math.round((stats.completedPoints / stats.totalPoints) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Tasks by Type */}
            <div className="grid grid-cols-5 gap-4">
              {["EPIC", "STORY", "TASK", "BUG", "SUBTASK"].map((type) => (
                <div key={type} className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {stats?.tasksByType[type] || 0}
                  </div>
                  <div className="text-xs text-gray-500 capitalize">{type.toLowerCase()}s</div>
                </div>
              ))}
            </div>
          </div>

          {/* Priority Distribution */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">By Priority</h2>
            <div className="space-y-4">
              {[
                { key: "HIGHEST", color: "bg-red-500", label: "Highest" },
                { key: "HIGH", color: "bg-orange-500", label: "High" },
                { key: "MEDIUM", color: "bg-yellow-500", label: "Medium" },
                { key: "LOW", color: "bg-green-500", label: "Low" },
                { key: "LOWEST", color: "bg-gray-400", label: "Lowest" },
              ].map(({ key, color, label }) => {
                const count = stats?.tasksByPriority[key] || 0;
                const percent = stats?.totalTasks
                  ? Math.round((count / stats.totalTasks) * 100)
                  : 0;
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-700">{label}</span>
                      <span className="font-medium text-gray-900">{count}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-2 ${color} rounded-full transition-all`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Upcoming Due Dates */}
        {(stats?.upcomingDueDates?.length || 0) > 0 && (
          <div className="mt-6 bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-400" />
              Upcoming Due Dates
            </h2>
            <div className="space-y-3">
              {stats?.upcomingDueDates.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-gray-500">{task.key}</span>
                    <span className="text-sm text-gray-900">{task.title}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-500">
                      {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                    {task.assignee && (
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white">
                        {task.assignee.name?.charAt(0) || "?"}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  subtext,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  subtext: string;
  color: string;
}) {
  const bgColors: Record<string, string> = {
    green: "bg-green-50",
    blue: "bg-blue-50",
    red: "bg-red-50",
    purple: "bg-purple-50",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl ${bgColors[color]}`}>{icon}</div>
        <div>
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{label}</div>
        </div>
      </div>
      <div className="text-xs text-gray-400 mt-3">{subtext}</div>
    </div>
  );
}
