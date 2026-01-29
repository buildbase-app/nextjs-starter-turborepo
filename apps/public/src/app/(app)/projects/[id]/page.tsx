"use client";

import { useState, useEffect, use, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Settings, Users, Plus, LayoutGrid, List, BarChart3, Calendar } from "lucide-react";
import { KanbanBoard, type Board, type Task } from "@/components/board";
import { SprintBoard } from "@/components/sprint";
import { TeamPanel } from "@/components/team";

interface Project {
  id: string;
  name: string;
  key: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  boards: Board[];
  members: { user: { id: string; name: string; email: string; image: string | null } }[];
  labels: { id: string; name: string; color: string }[];
  sprints: { id: string; name: string; status: string }[];
}

type ViewMode = "board" | "sprint" | "list";

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeBoard, setActiveBoard] = useState<Board | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [showTeamPanel, setShowTeamPanel] = useState(false);

  const fetchProject = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${id}`);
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

  const handleTaskMove = async (taskId: string, newColumnId: string, newOrder: number) => {
    try {
      await fetch(`/api/tasks/${taskId}`, {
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
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          columnId,
          reporterId: "demo-user",
        }),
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
      await fetch(`/api/tasks/${taskId}`, {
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Project not found</h1>
        <Link href="/projects" className="text-blue-600 hover:underline">
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link
                href="/projects"
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold text-white"
                  style={{ backgroundColor: project.color || "#6366f1" }}
                >
                  {project.icon || project.key.charAt(0)}
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-gray-900">{project.name}</h1>
                  <span className="text-xs font-mono text-gray-500">{project.key}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1 mr-2">
                <button
                  onClick={() => setViewMode("board")}
                  className={`p-2 rounded-md ${viewMode === "board" ? "bg-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  title="Board View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("sprint")}
                  className={`p-2 rounded-md ${viewMode === "sprint" ? "bg-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  title="Sprint View"
                >
                  <Calendar className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-2 rounded-md ${viewMode === "list" ? "bg-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  title="List View"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
              <Link
                href={`/projects/${id}/dashboard`}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                title="Dashboard"
              >
                <BarChart3 className="w-5 h-5" />
              </Link>
              <button 
                onClick={() => setShowTeamPanel(true)}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                title="Team"
              >
                <Users className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Board Tabs - only show in board view */}
        {viewMode === "board" && (
          <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 border-t border-gray-100">
            <div className="flex items-center gap-1 h-12 overflow-x-auto">
              {project.boards.map((board) => (
                <button
                  key={board.id}
                  onClick={() => setActiveBoard(board)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                    activeBoard?.id === board.id
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {board.name}
                </button>
              ))}
              <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Content */}
      {viewMode === "board" && activeBoard && (
        <KanbanBoard
          board={{ ...activeBoard, project: { id: project.id, name: project.name, key: project.key } }}
          members={project.members.map((m) => m.user)}
          onTaskMove={handleTaskMove}
          onTaskCreate={handleTaskCreate}
          onTaskUpdate={handleTaskUpdate}
          onRefresh={fetchProject}
        />
      )}

      {viewMode === "sprint" && (
        <SprintBoard
          projectId={id}
          onTaskClick={(taskId) => {
            // Could open task modal here
            console.log("Task clicked:", taskId);
          }}
        />
      )}

      {viewMode === "list" && (
        <div className="p-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Key</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Priority</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Assignee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {project.boards.flatMap((board) =>
                  board.columns.flatMap((column) =>
                    column.tasks.map((task) => (
                      <tr key={task.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-mono text-gray-500">{task.key}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{task.title}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-700">
                            {task.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-700">
                            {task.priority.toLowerCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {task.assignee ? (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white">
                                {task.assignee.name?.charAt(0) || "?"}
                              </div>
                              <span className="text-sm text-gray-700">{task.assignee.name}</span>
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
      />
    </div>
  );
}
