"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, AlertCircle, FolderKanban, ArrowRight, Calendar, Target } from "lucide-react";
import { Routes } from "@/data/routes";

interface Task {
  id: string;
  key: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  column: {
    board: {
      project: {
        id: string;
        name: string;
        key: string;
        color: string | null;
      };
    };
  };
}

interface Project {
  id: string;
  name: string;
  key: string;
  color: string | null;
  icon: string | null;
  _count: { boards: number; members: number };
}

interface Sprint {
  id: string;
  name: string;
  goal: string | null;
  endDate: string | null;
  project: {
    id: string;
    name: string;
    key: string;
    color: string | null;
  };
  _count: { tasks: number };
  completedTasks: number;
  progress: number;
}

interface DashboardData {
  myTasks: Task[];
  recentProjects: Project[];
  activeSprints: Sprint[];
  stats: {
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    tasksDueToday: number;
  };
}

const priorityColors: Record<string, string> = {
  HIGHEST: "text-red-600",
  HIGH: "text-orange-600",
  MEDIUM: "text-yellow-600",
  LOW: "text-green-600",
  LOWEST: "text-gray-500",
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch (error) {
      console.error("Failed to fetch dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p className="text-gray-500">Failed to load dashboard</p>
      </div>
    );
  }

  const formatDueDate = (dateStr: string | null) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diff < 0) return { text: `${Math.abs(diff)}d overdue`, color: "text-red-600" };
    if (diff === 0) return { text: "Today", color: "text-orange-600" };
    if (diff === 1) return { text: "Tomorrow", color: "text-yellow-600" };
    if (diff <= 7) return { text: `${diff}d`, color: "text-gray-600" };
    return { text: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }), color: "text-gray-500" };
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Stats */}
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
          label="Completed"
          value={data.stats.completedTasks}
          subtext={`of ${data.stats.totalTasks} total`}
        />
        <StatCard
          icon={<Clock className="h-5 w-5 text-blue-600" />}
          label="In Progress"
          value={data.stats.totalTasks - data.stats.completedTasks}
          subtext="active tasks"
        />
        <StatCard
          icon={<Calendar className="h-5 w-5 text-orange-600" />}
          label="Due Today"
          value={data.stats.tasksDueToday}
          subtext="tasks"
        />
        <StatCard
          icon={<AlertCircle className="h-5 w-5 text-red-600" />}
          label="Overdue"
          value={data.stats.overdueTasks}
          subtext="tasks"
          alert={data.stats.overdueTasks > 0}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* My Tasks */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-100 p-4">
              <h2 className="font-semibold text-gray-900">My Tasks</h2>
              <Link
                href={Routes.projects}
                className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
              >
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="divide-y divide-gray-100">
              {data.myTasks.length === 0 ? (
                <p className="py-8 text-center text-gray-500">No tasks assigned to you</p>
              ) : (
                data.myTasks.map(task => {
                  const due = formatDueDate(task.dueDate);
                  return (
                    <Link
                      key={task.id}
                      href={Routes.project(task.column.board.project.id)}
                      className="flex items-center gap-4 p-4 hover:bg-gray-50"
                    >
                      <div
                        className="h-2 w-2 flex-shrink-0 rounded-full"
                        style={{ backgroundColor: task.column.board.project.color || "#6366f1" }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-gray-400">{task.key}</span>
                          <span className={`text-xs ${priorityColors[task.priority]}`}>
                            {task.priority.toLowerCase()}
                          </span>
                        </div>
                        <p className="truncate text-sm text-gray-900">{task.title}</p>
                      </div>
                      {due && <span className={`text-xs ${due.color} flex-shrink-0`}>{due.text}</span>}
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Active Sprints */}
          {data.activeSprints.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 p-4">
                <h2 className="flex items-center gap-2 font-semibold text-gray-900">
                  <Target className="h-4 w-4 text-blue-600" />
                  Active Sprints
                </h2>
              </div>
              <div className="divide-y divide-gray-100">
                {data.activeSprints.map(sprint => (
                  <Link key={sprint.id} href={Routes.project(sprint.project.id)} className="block p-4 hover:bg-gray-50">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">{sprint.name}</span>
                      <span className="text-xs text-gray-500">
                        {sprint.completedTasks}/{sprint._count.tasks}
                      </span>
                    </div>
                    <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full bg-green-500 transition-all" style={{ width: `${sprint.progress}%` }} />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded" style={{ backgroundColor: sprint.project.color || "#6366f1" }} />
                      <span className="text-xs text-gray-500">{sprint.project.name}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Recent Projects */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-100 p-4">
              <h2 className="flex items-center gap-2 font-semibold text-gray-900">
                <FolderKanban className="h-4 w-4 text-purple-600" />
                Recent Projects
              </h2>
              <Link href={Routes.projects} className="text-sm text-blue-600 hover:text-blue-700">
                All
              </Link>
            </div>
            <div className="divide-y divide-gray-100">
              {data.recentProjects.length === 0 ? (
                <p className="py-4 text-center text-gray-500">No projects yet</p>
              ) : (
                data.recentProjects.map(project => (
                  <Link
                    key={project.id}
                    href={Routes.project(project.id)}
                    className="flex items-center gap-3 p-4 hover:bg-gray-50"
                  >
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
                      style={{ backgroundColor: project.color || "#6366f1" }}
                    >
                      {project.icon || project.key.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{project.name}</p>
                      <p className="text-xs text-gray-500">{project._count.members} members</p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  subtext,
  alert,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  subtext: string;
  alert?: boolean;
}) {
  return (
    <div className={`rounded-xl border bg-white p-4 ${alert ? "border-red-200 bg-red-50" : "border-gray-200"}`}>
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-400">{subtext}</p>
        </div>
      </div>
    </div>
  );
}
