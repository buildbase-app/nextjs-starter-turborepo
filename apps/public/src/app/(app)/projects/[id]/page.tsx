"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { ArrowLeft, Settings, Users, LayoutGrid, List, Plus } from "lucide-react";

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

interface Board {
  id: string;
  name: string;
  type: string;
  isDefault: boolean;
  columns: Column[];
}

interface Column {
  id: string;
  name: string;
  order: number;
  color: string | null;
  tasks: Task[];
}

interface Task {
  id: string;
  key: string;
  title: string;
  status: string;
  priority: string;
  type: string;
  assignee: { id: string; name: string; image: string | null } | null;
}

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeBoard, setActiveBoard] = useState<Board | null>(null);

  useEffect(() => {
    fetchProject();
  }, [id]);

  const fetchProject = async () => {
    try {
      const res = await fetch(`/api/projects/${id}`);
      const data = await res.json();
      if (data.success) {
        setProject(data.data);
        // Set default board as active
        const defaultBoard = data.data.boards.find((b: Board) => b.isDefault) || data.data.boards[0];
        setActiveBoard(defaultBoard);
      }
    } catch (error) {
      console.error("Failed to fetch project:", error);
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
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                <Users className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Board Tabs */}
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
      </header>

      {/* Board Content */}
      {activeBoard && (
        <div className="p-6 overflow-x-auto">
          <div className="flex gap-4 min-w-max">
            {activeBoard.columns.map((column) => (
              <div
                key={column.id}
                className="w-80 bg-gray-100 rounded-xl p-4 flex-shrink-0"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {column.color && (
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: column.color }}
                      />
                    )}
                    <h3 className="font-medium text-gray-900">{column.name}</h3>
                    <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">
                      {column.tasks.length}
                    </span>
                  </div>
                  <button className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Tasks */}
                <div className="space-y-3">
                  {column.tasks.map((task) => (
                    <Link
                      key={task.id}
                      href={`/projects/${project.id}/board?task=${task.id}`}
                      className="block bg-white rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow border border-gray-200"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-xs font-mono text-gray-500">{task.key}</span>
                        <PriorityBadge priority={task.priority} />
                      </div>
                      <h4 className="text-sm font-medium text-gray-900 mb-2">{task.title}</h4>
                      <div className="flex items-center justify-between">
                        <TypeBadge type={task.type} />
                        {task.assignee && (
                          <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center text-xs font-medium text-gray-600">
                            {task.assignee.name?.charAt(0) || "?"}
                          </div>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Add Task Button */}
                <button className="w-full mt-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors">
                  + Add task
                </button>
              </div>
            ))}

            {/* Add Column */}
            <button className="w-80 h-fit bg-gray-100/50 border-2 border-dashed border-gray-200 rounded-xl p-4 text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-colors flex-shrink-0">
              <Plus className="w-5 h-5 mx-auto mb-1" />
              <span className="text-sm">Add Column</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    HIGHEST: "bg-red-100 text-red-700",
    HIGH: "bg-orange-100 text-orange-700",
    MEDIUM: "bg-yellow-100 text-yellow-700",
    LOW: "bg-green-100 text-green-700",
    LOWEST: "bg-gray-100 text-gray-700",
  };
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded ${colors[priority] || colors.MEDIUM}`}>
      {priority.toLowerCase()}
    </span>
  );
}

function TypeBadge({ type }: { type: string }) {
  const icons: Record<string, string> = {
    EPIC: "⚡",
    STORY: "📖",
    TASK: "✓",
    BUG: "🐛",
    SUBTASK: "↳",
  };
  return (
    <span className="text-xs text-gray-500">
      {icons[type] || "✓"} {type.toLowerCase()}
    </span>
  );
}
