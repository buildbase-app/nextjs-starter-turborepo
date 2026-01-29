"use client";

import { useState, useEffect, use, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Settings, Users, Plus, LayoutGrid, List, Calendar } from "lucide-react";
import { Routes } from "@/data/routes";
import {
  KanbanBoard,
  SprintBoard,
  FilterBar,
  createInitialFilterState,
  hasActiveFilters,
  filterTasks,
} from "@/components/board";
import type { FilterState } from "@/components/board";
import { TeamPanel } from "@/components/team";
import { useUser } from "@/store/hooks";
import type { Board, Task, Column } from "@/components/board/types";

interface Project {
  id: string;
  name: string;
  key: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  boards: Board[];
  members: { user: { id: string; name: string | null; email: string; image: string | null } }[];
  labels: { id: string; name: string; color: string }[];
}

type ViewMode = "board" | "sprint" | "list";

// Parse filters from URL search params
function parseFiltersFromParams(searchParams: URLSearchParams): FilterState {
  return {
    q: searchParams.get("q") || "",
    assigneeIds: searchParams.get("assigneeIds")?.split(",").filter(Boolean) || [],
    labelIds: searchParams.get("labelIds")?.split(",").filter(Boolean) || [],
    priorities: searchParams.get("priorities")?.split(",").filter(Boolean) || [],
    dueAfter: searchParams.get("dueAfter") || "",
    dueBefore: searchParams.get("dueBefore") || "",
  };
}

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useUser();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeBoard, setActiveBoard] = useState<Board | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [showTeamPanel, setShowTeamPanel] = useState(false);

  // Initialize filters from URL params
  const [filters, setFilters] = useState<FilterState>(() => parseFiltersFromParams(searchParams));

  const fetchProject = useCallback(async () => {
    try {
      const res = await fetch(Routes.api.project(id));
      const data = await res.json();
      if (data.success) {
        setProject(data.data);
        const defaultBoard = data.data.boards.find((b: Board) => b.isDefault) || data.data.boards[0];
        setActiveBoard(defaultBoard);
      }
    } catch (error) {
      console.error("Failed to fetch project:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  // Update URL when filters change
  const handleFilterChange = useCallback(
    (newFilters: FilterState) => {
      setFilters(newFilters);

      const params = new URLSearchParams();
      if (newFilters.q) params.set("q", newFilters.q);
      if (newFilters.assigneeIds.length > 0) params.set("assigneeIds", newFilters.assigneeIds.join(","));
      if (newFilters.labelIds.length > 0) params.set("labelIds", newFilters.labelIds.join(","));
      if (newFilters.priorities.length > 0) params.set("priorities", newFilters.priorities.join(","));
      if (newFilters.dueAfter) params.set("dueAfter", newFilters.dueAfter);
      if (newFilters.dueBefore) params.set("dueBefore", newFilters.dueBefore);

      const queryString = params.toString();
      router.replace(`/projects/${id}${queryString ? `?${queryString}` : ""}`, { scroll: false });
    },
    [id, router]
  );

  // Apply filters to active board
  const filteredBoard = useMemo(() => {
    if (!activeBoard) return null;

    if (!hasActiveFilters(filters)) return activeBoard;

    return {
      ...activeBoard,
      columns: activeBoard.columns.map((column: Column) => ({
        ...column,
        tasks: filterTasks(column.tasks, filters),
      })),
    };
  }, [activeBoard, filters]);

  const handleTaskMove = async (taskId: string, newColumnId: string, newOrder: number) => {
    try {
      await fetch(Routes.api.task(taskId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnId: newColumnId, order: newOrder }),
      });
    } catch (error) {
      console.error("Failed to move task:", error);
    }
  };

  const handleTaskCreate = async (columnId: string, title: string): Promise<Task | null> => {
    try {
      const res = await fetch(Routes.api.tasks, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, columnId }),
      });
      const data = await res.json();
      if (data.success) {
        return data.data;
      }
    } catch (error) {
      console.error("Failed to create task:", error);
    }
    return null;
  };

  const handleTaskUpdate = async (taskId: string, data: Partial<Task>) => {
    try {
      await fetch(Routes.api.task(taskId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50">
        <h1 className="mb-4 text-2xl font-bold text-gray-900">Project not found</h1>
        <Link href={Routes.projects} className="text-blue-600 hover:underline">
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-full px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href={Routes.projects}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-lg font-bold text-white"
                  style={{ backgroundColor: project.color || "#6366f1" }}
                >
                  {project.icon || project.key.charAt(0)}
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-gray-900">{project.name}</h1>
                  <span className="font-mono text-xs text-gray-500">{project.key}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* View Mode Toggle */}
              <div className="mr-2 flex items-center rounded-lg bg-gray-100 p-1">
                <button
                  onClick={() => setViewMode("board")}
                  className={`rounded-md p-2 ${viewMode === "board" ? "bg-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  title="Board View"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("sprint")}
                  className={`rounded-md p-2 ${viewMode === "sprint" ? "bg-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  title="Sprint View"
                >
                  <Calendar className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-2 ${viewMode === "list" ? "bg-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  title="List View"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
              <button
                onClick={() => setShowTeamPanel(true)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                title="Team"
              >
                <Users className="h-5 w-5" />
              </button>
              <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700">
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Board Tabs */}
        {viewMode === "board" && (
          <div className="mx-auto max-w-full border-t border-gray-100 px-4 sm:px-6 lg:px-8">
            <div className="flex h-12 items-center gap-1 overflow-x-auto">
              {project.boards.map(board => (
                <button
                  key={board.id}
                  onClick={() => setActiveBoard(board)}
                  className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    activeBoard?.id === board.id ? "bg-blue-100 text-blue-700" : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {board.name}
                </button>
              ))}
              <button className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Filter Bar */}
      {viewMode === "board" && activeBoard && (
        <FilterBar
          members={project.members.map(m => m.user)}
          labels={project.labels}
          filters={filters}
          onChange={handleFilterChange}
        />
      )}

      {/* Content */}
      {viewMode === "board" && filteredBoard && (
        <KanbanBoard
          board={{ ...filteredBoard, project: { id: project.id, name: project.name, key: project.key } }}
          members={project.members.map(m => m.user)}
          labels={project.labels}
          currentUserId={user.id || undefined}
          onTaskMove={handleTaskMove}
          onTaskCreate={handleTaskCreate}
          onTaskUpdate={handleTaskUpdate}
          onRefresh={fetchProject}
        />
      )}

      {viewMode === "sprint" && <SprintBoard projectId={id} members={project.members.map(m => m.user)} />}

      {viewMode === "list" && (
        <div className="p-6">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="w-full">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Key</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Title</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Priority</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Assignee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {project.boards.flatMap(board =>
                  board.columns.flatMap(column =>
                    column.tasks.map(task => (
                      <tr key={task.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-sm text-gray-500">{task.key}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{task.title}</td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
                            {task.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-yellow-100 px-2 py-1 text-xs text-yellow-700">
                            {task.priority.toLowerCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {task.assignee ? (
                            <div className="flex items-center gap-2">
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-medium text-white">
                                {(task.assignee.name || task.assignee.email).charAt(0).toUpperCase()}
                              </div>
                              <span className="text-sm text-gray-700">{task.assignee.name || task.assignee.email}</span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">Unassigned</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Team Panel */}
      <TeamPanel
        projectId={id}
        isOpen={showTeamPanel}
        onClose={() => setShowTeamPanel(false)}
        currentUserId={user.id || undefined}
      />
    </div>
  );
}
