"use client";

import { useState, useEffect } from "react";
import { Plus, Play, CheckCircle, Calendar, Target, ChevronDown, ChevronRight } from "lucide-react";

interface Task {
  id: string;
  key: string;
  title: string;
  status: string;
  priority: string;
  storyPoints: number | null;
  assignee: { id: string; name: string; image: string | null } | null;
}

interface Sprint {
  id: string;
  name: string;
  goal: string | null;
  status: "PLANNED" | "ACTIVE" | "COMPLETED";
  startDate: string | null;
  endDate: string | null;
  tasks: Task[];
  stats: {
    totalTasks: number;
    completedTasks: number;
    totalPoints: number;
    completedPoints: number;
    progress: number;
  };
}

interface SprintBoardProps {
  projectId: string;
  onTaskClick: (taskId: string) => void;
}

export function SprintBoard({ projectId, onTaskClick }: SprintBoardProps) {
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [backlogTasks, setBacklogTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSprints, setExpandedSprints] = useState<Set<string>>(new Set());
  const [showBacklog, setShowBacklog] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchSprints();
    fetchBacklog();
  }, [projectId]);

  const fetchSprints = async () => {
    try {
      const res = await fetch(`/api/sprints?projectId=${projectId}`);
      const data = await res.json();
      if (data.success) {
        setSprints(data.data);
        // Auto-expand active sprint
        const activeSprint = data.data.find((s: Sprint) => s.status === "ACTIVE");
        if (activeSprint) {
          setExpandedSprints(new Set([activeSprint.id]));
        }
      }
    } catch (error) {
      console.error("Failed to fetch sprints:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBacklog = async () => {
    try {
      const res = await fetch(`/api/tasks?projectId=${projectId}&noSprint=true`);
      const data = await res.json();
      if (data.success) {
        setBacklogTasks(data.data.filter((t: Task) => !t.sprintId));
      }
    } catch (error) {
      console.error("Failed to fetch backlog:", error);
    }
  };

  const createSprint = async (name: string, goal: string) => {
    try {
      const res = await fetch("/api/sprints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, goal, projectId }),
      });
      const data = await res.json();
      if (data.success) {
        setSprints([...sprints, { ...data.data, tasks: [], stats: { totalTasks: 0, completedTasks: 0, totalPoints: 0, completedPoints: 0, progress: 0 } }]);
        setShowCreateModal(false);
      }
    } catch (error) {
      console.error("Failed to create sprint:", error);
    }
  };

  const startSprint = async (sprintId: string) => {
    try {
      const res = await fetch(`/api/sprints/${sprintId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACTIVE" }),
      });
      if (res.ok) {
        fetchSprints();
      }
    } catch (error) {
      console.error("Failed to start sprint:", error);
    }
  };

  const completeSprint = async (sprintId: string) => {
    if (!confirm("Complete this sprint? Incomplete tasks will remain in the sprint.")) return;
    try {
      const res = await fetch(`/api/sprints/${sprintId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      if (res.ok) {
        fetchSprints();
      }
    } catch (error) {
      console.error("Failed to complete sprint:", error);
    }
  };

  const toggleSprint = (sprintId: string) => {
    setExpandedSprints((prev) => {
      const next = new Set(prev);
      if (next.has(sprintId)) {
        next.delete(sprintId);
      } else {
        next.add(sprintId);
      }
      return next;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE": return "bg-green-100 text-green-700";
      case "COMPLETED": return "bg-gray-100 text-gray-600";
      default: return "bg-blue-100 text-blue-700";
    }
  };

  if (loading) {
    return <div className="p-6">Loading sprints...</div>;
  }

  return (
    <div className="p-6 space-y-4">
      {/* Active Sprint */}
      {sprints.filter((s) => s.status === "ACTIVE").map((sprint) => (
        <SprintCard
          key={sprint.id}
          sprint={sprint}
          isExpanded={expandedSprints.has(sprint.id)}
          onToggle={() => toggleSprint(sprint.id)}
          onTaskClick={onTaskClick}
          onComplete={() => completeSprint(sprint.id)}
        />
      ))}

      {/* Planned Sprints */}
      {sprints.filter((s) => s.status === "PLANNED").map((sprint) => (
        <SprintCard
          key={sprint.id}
          sprint={sprint}
          isExpanded={expandedSprints.has(sprint.id)}
          onToggle={() => toggleSprint(sprint.id)}
          onTaskClick={onTaskClick}
          onStart={() => startSprint(sprint.id)}
        />
      ))}

      {/* Create Sprint Button */}
      <button
        onClick={() => setShowCreateModal(true)}
        className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-blue-400 hover:text-blue-600 flex items-center justify-center gap-2 transition-colors"
      >
        <Plus className="w-5 h-5" />
        Create Sprint
      </button>

      {/* Backlog */}
      <div className="mt-8">
        <button
          onClick={() => setShowBacklog(!showBacklog)}
          className="flex items-center gap-2 text-lg font-semibold text-gray-900 mb-4"
        >
          {showBacklog ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          Backlog
          <span className="text-sm font-normal text-gray-500">({backlogTasks.length} items)</span>
        </button>
        {showBacklog && (
          <div className="space-y-2">
            {backlogTasks.map((task) => (
              <TaskRow key={task.id} task={task} onClick={() => onTaskClick(task.id)} />
            ))}
            {backlogTasks.length === 0 && (
              <p className="text-gray-500 text-sm py-4">No items in backlog</p>
            )}
          </div>
        )}
      </div>

      {/* Completed Sprints */}
      {sprints.filter((s) => s.status === "COMPLETED").length > 0 && (
        <div className="mt-8 pt-8 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Completed Sprints</h3>
          {sprints.filter((s) => s.status === "COMPLETED").map((sprint) => (
            <SprintCard
              key={sprint.id}
              sprint={sprint}
              isExpanded={expandedSprints.has(sprint.id)}
              onToggle={() => toggleSprint(sprint.id)}
              onTaskClick={onTaskClick}
            />
          ))}
        </div>
      )}

      {/* Create Sprint Modal */}
      {showCreateModal && (
        <CreateSprintModal
          onClose={() => setShowCreateModal(false)}
          onCreate={createSprint}
        />
      )}
    </div>
  );
}

function SprintCard({
  sprint,
  isExpanded,
  onToggle,
  onTaskClick,
  onStart,
  onComplete,
}: {
  sprint: Sprint;
  isExpanded: boolean;
  onToggle: () => void;
  onTaskClick: (taskId: string) => void;
  onStart?: () => void;
  onComplete?: () => void;
}) {
  const statusColor = sprint.status === "ACTIVE" 
    ? "bg-green-100 text-green-700" 
    : sprint.status === "COMPLETED" 
      ? "bg-gray-100 text-gray-600" 
      : "bg-blue-100 text-blue-700";

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div
        onClick={onToggle}
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
      >
        <div className="flex items-center gap-3">
          {isExpanded ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">{sprint.name}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor}`}>
                {sprint.status}
              </span>
            </div>
            {sprint.goal && (
              <p className="text-sm text-gray-500 mt-0.5">{sprint.goal}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          {/* Progress */}
          <div className="text-right">
            <div className="text-sm font-medium text-gray-900">
              {sprint.stats.completedTasks}/{sprint.stats.totalTasks} tasks
            </div>
            <div className="w-32 h-2 bg-gray-200 rounded-full mt-1">
              <div
                className="h-2 bg-green-500 rounded-full transition-all"
                style={{ width: `${sprint.stats.progress}%` }}
              />
            </div>
          </div>
          {/* Actions */}
          {sprint.status === "PLANNED" && onStart && (
            <button
              onClick={(e) => { e.stopPropagation(); onStart(); }}
              className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700"
            >
              <Play className="w-4 h-4" />
              Start
            </button>
          )}
          {sprint.status === "ACTIVE" && onComplete && (
            <button
              onClick={(e) => { e.stopPropagation(); onComplete(); }}
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
            >
              <CheckCircle className="w-4 h-4" />
              Complete
            </button>
          )}
        </div>
      </div>

      {/* Tasks */}
      {isExpanded && (
        <div className="border-t border-gray-200 p-4 space-y-2">
          {sprint.tasks.map((task) => (
            <TaskRow key={task.id} task={task} onClick={() => onTaskClick(task.id)} />
          ))}
          {sprint.tasks.length === 0 && (
            <p className="text-gray-500 text-sm py-2">No tasks in this sprint</p>
          )}
        </div>
      )}
    </div>
  );
}

function TaskRow({ task, onClick }: { task: Task; onClick: () => void }) {
  const priorityColors: Record<string, string> = {
    HIGHEST: "text-red-500",
    HIGH: "text-orange-500",
    MEDIUM: "text-yellow-500",
    LOW: "text-green-500",
    LOWEST: "text-gray-400",
  };

  const statusColors: Record<string, string> = {
    TODO: "bg-gray-100 text-gray-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    IN_REVIEW: "bg-yellow-100 text-yellow-700",
    DONE: "bg-green-100 text-green-700",
  };

  return (
    <div
      onClick={onClick}
      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer"
    >
      <div className="flex items-center gap-3">
        <span className="text-xs font-mono text-gray-500">{task.key}</span>
        <span className="text-sm text-gray-900">{task.title}</span>
      </div>
      <div className="flex items-center gap-3">
        {task.storyPoints && (
          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded">
            {task.storyPoints} pts
          </span>
        )}
        <span className={`text-xs px-2 py-0.5 rounded ${statusColors[task.status] || statusColors.TODO}`}>
          {task.status.replace("_", " ")}
        </span>
        {task.assignee && (
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white">
            {task.assignee.name?.charAt(0) || "?"}
          </div>
        )}
      </div>
    </div>
  );
}

function CreateSprintModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, goal: string) => void;
}) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onCreate(name.trim(), goal.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <h2 className="text-xl font-semibold mb-4">Create Sprint</h2>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sprint Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Sprint 1"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sprint Goal (optional)
              </label>
              <textarea
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="What do you want to achieve?"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create Sprint
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
