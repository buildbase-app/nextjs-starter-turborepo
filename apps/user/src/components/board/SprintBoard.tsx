"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Play, CheckCircle, Calendar, Target, ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import { Routes } from "@/data/routes";
import type { Task, Member } from "./types";

interface Sprint {
  id: string;
  name: string;
  goal: string | null;
  status: "PLANNED" | "ACTIVE" | "COMPLETED";
  startDate: string | null;
  endDate: string | null;
  tasks: Task[];
  _count: { tasks: number };
}

interface SprintBoardProps {
  projectId: string;
  members?: Member[];
  onTaskClick?: (task: Task) => void;
}

export function SprintBoard({ projectId, members = [], onTaskClick }: SprintBoardProps) {
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [backlogTasks, setBacklogTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [expandedSprints, setExpandedSprints] = useState<Set<string>>(new Set());

  const fetchSprints = useCallback(async () => {
    try {
      const res = await fetch(Routes.api.projectSprints(projectId));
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
    }
  }, [projectId]);

  const fetchBacklog = useCallback(async () => {
    try {
      // Tasks without sprint = backlog
      const res = await fetch(`${Routes.api.tasks}?projectId=${projectId}`);
      const data = await res.json();
      if (data.success) {
        setBacklogTasks(data.data.filter((t: Task) => !t.sprintId));
      }
    } catch (error) {
      console.error("Failed to fetch backlog:", error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchSprints();
    fetchBacklog();
  }, [fetchSprints, fetchBacklog]);

  const handleStartSprint = async (sprintId: string) => {
    try {
      const res = await fetch(Routes.api.sprints(sprintId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACTIVE" }),
      });
      const data = await res.json();
      if (data.success) {
        fetchSprints();
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Failed to start sprint:", error);
    }
  };

  const handleCompleteSprint = async (sprintId: string) => {
    if (!confirm("Complete this sprint? Incomplete tasks will remain in the sprint.")) return;

    try {
      const res = await fetch(Routes.api.sprints(sprintId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      const data = await res.json();
      if (data.success) {
        fetchSprints();
      }
    } catch (error) {
      console.error("Failed to complete sprint:", error);
    }
  };

  const handleDeleteSprint = async (sprintId: string) => {
    if (!confirm("Delete this sprint? Tasks will be moved to backlog.")) return;

    try {
      const res = await fetch(Routes.api.sprints(sprintId), { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        fetchSprints();
        fetchBacklog();
      }
    } catch (error) {
      console.error("Failed to delete sprint:", error);
    }
  };

  const handleMoveToSprint = async (taskId: string, sprintId: string | null) => {
    try {
      const res = await fetch(Routes.api.task(taskId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sprintId }),
      });
      const data = await res.json();
      if (data.success) {
        fetchSprints();
        fetchBacklog();
      }
    } catch (error) {
      console.error("Failed to move task:", error);
    }
  };

  const toggleSprint = (sprintId: string) => {
    setExpandedSprints(prev => {
      const next = new Set(prev);
      if (next.has(sprintId)) {
        next.delete(sprintId);
      } else {
        next.add(sprintId);
      }
      return next;
    });
  };

  const activeSprint = sprints.find(s => s.status === "ACTIVE");
  const plannedSprints = sprints.filter(s => s.status === "PLANNED");
  const completedSprints = sprints.filter(s => s.status === "COMPLETED");

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Active Sprint */}
      {activeSprint && (
        <SprintSection
          sprint={activeSprint}
          isExpanded={expandedSprints.has(activeSprint.id)}
          onToggle={() => toggleSprint(activeSprint.id)}
          onComplete={() => handleCompleteSprint(activeSprint.id)}
          onMoveTask={handleMoveToSprint}
          onTaskClick={onTaskClick}
          isActive
        />
      )}

      {/* Backlog */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 p-4">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-gray-900">Backlog</h3>
            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-sm text-gray-500">{backlogTasks.length}</span>
          </div>
        </div>
        <div className="divide-y divide-gray-100">
          {backlogTasks.length === 0 ? (
            <p className="py-8 text-center text-gray-500">No tasks in backlog</p>
          ) : (
            backlogTasks.map(task => (
              <TaskRow
                key={task.id}
                task={task}
                sprints={plannedSprints}
                activeSprint={activeSprint}
                onMoveToSprint={handleMoveToSprint}
                onClick={() => onTaskClick?.(task)}
              />
            ))
          )}
        </div>
      </div>

      {/* Planned Sprints */}
      {plannedSprints.map(sprint => (
        <SprintSection
          key={sprint.id}
          sprint={sprint}
          isExpanded={expandedSprints.has(sprint.id)}
          onToggle={() => toggleSprint(sprint.id)}
          onStart={() => handleStartSprint(sprint.id)}
          onDelete={() => handleDeleteSprint(sprint.id)}
          onMoveTask={handleMoveToSprint}
          onTaskClick={onTaskClick}
        />
      ))}

      {/* Create Sprint Button */}
      <button
        onClick={() => setShowCreateModal(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 py-3 text-gray-500 transition-colors hover:border-gray-300 hover:text-gray-700"
      >
        <Plus className="h-4 w-4" />
        Create Sprint
      </button>

      {/* Completed Sprints (collapsed) */}
      {completedSprints.length > 0 && (
        <div className="text-sm text-gray-500">
          <details>
            <summary className="cursor-pointer hover:text-gray-700">
              {completedSprints.length} completed sprint{completedSprints.length !== 1 ? "s" : ""}
            </summary>
            <div className="mt-2 space-y-2">
              {completedSprints.map(sprint => (
                <div key={sprint.id} className="flex items-center gap-2 text-gray-400">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  {sprint.name} ({sprint._count.tasks} tasks)
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* Create Sprint Modal */}
      {showCreateModal && (
        <CreateSprintModal
          projectId={projectId}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            fetchSprints();
          }}
        />
      )}
    </div>
  );
}

function SprintSection({
  sprint,
  isExpanded,
  onToggle,
  onStart,
  onComplete,
  onDelete,
  onMoveTask,
  onTaskClick,
  isActive,
}: {
  sprint: Sprint;
  isExpanded: boolean;
  onToggle: () => void;
  onStart?: () => void;
  onComplete?: () => void;
  onDelete?: () => void;
  onMoveTask: (taskId: string, sprintId: string | null) => void;
  onTaskClick?: (task: Task) => void;
  isActive?: boolean;
}) {
  const completedTasks = sprint.tasks.filter(t => t.status === "DONE").length;
  const progress = sprint.tasks.length > 0 ? (completedTasks / sprint.tasks.length) * 100 : 0;

  return (
    <div
      className={`overflow-hidden rounded-xl border bg-white ${isActive ? "border-blue-200 ring-1 ring-blue-100" : "border-gray-200"}`}
    >
      <div
        className={`flex cursor-pointer items-center justify-between p-4 ${isActive ? "bg-blue-50" : "bg-gray-50"}`}
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-gray-400" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">{sprint.name}</h3>
              {isActive && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Active</span>}
            </div>
            {sprint.goal && <p className="mt-0.5 text-sm text-gray-500">{sprint.goal}</p>}
          </div>
        </div>
        <div className="flex items-center gap-4" onClick={e => e.stopPropagation()}>
          {sprint.startDate && sprint.endDate && (
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Calendar className="h-3 w-3" />
              {new Date(sprint.startDate).toLocaleDateString()} - {new Date(sprint.endDate).toLocaleDateString()}
            </span>
          )}
          <span className="text-sm text-gray-500">
            {completedTasks}/{sprint.tasks.length} done
          </span>
          {isActive && onComplete && (
            <button
              onClick={onComplete}
              className="rounded-lg bg-green-100 px-3 py-1 text-sm text-green-700 hover:bg-green-200"
            >
              Complete Sprint
            </button>
          )}
          {!isActive && onStart && sprint.tasks.length > 0 && (
            <button
              onClick={onStart}
              className="flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-1 text-sm text-blue-700 hover:bg-blue-200"
            >
              <Play className="h-3 w-3" />
              Start
            </button>
          )}
          {!isActive && onDelete && (
            <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-500">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {sprint.tasks.length > 0 && (
        <div className="h-1 bg-gray-100">
          <div className="h-full bg-green-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Tasks */}
      {isExpanded && (
        <div className="divide-y divide-gray-100">
          {sprint.tasks.length === 0 ? (
            <p className="py-8 text-center text-gray-500">No tasks in this sprint</p>
          ) : (
            sprint.tasks.map(task => (
              <TaskRow
                key={task.id}
                task={task}
                onRemoveFromSprint={() => onMoveTask(task.id, null)}
                onClick={() => onTaskClick?.(task)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function TaskRow({
  task,
  sprints,
  activeSprint,
  onMoveToSprint,
  onRemoveFromSprint,
  onClick,
}: {
  task: Task;
  sprints?: Sprint[];
  activeSprint?: Sprint;
  onMoveToSprint?: (taskId: string, sprintId: string | null) => void;
  onRemoveFromSprint?: () => void;
  onClick?: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  const priorityColors: Record<string, string> = {
    HIGHEST: "bg-red-100 text-red-700",
    HIGH: "bg-orange-100 text-orange-700",
    MEDIUM: "bg-yellow-100 text-yellow-700",
    LOW: "bg-green-100 text-green-700",
    LOWEST: "bg-gray-100 text-gray-600",
  };

  const statusColors: Record<string, string> = {
    TODO: "bg-gray-100 text-gray-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    IN_REVIEW: "bg-yellow-100 text-yellow-700",
    DONE: "bg-green-100 text-green-700",
  };

  return (
    <div className="group flex cursor-pointer items-center gap-4 p-3 hover:bg-gray-50" onClick={onClick}>
      <span className="w-20 font-mono text-xs text-gray-400">{task.key}</span>
      <span className="flex-1 truncate text-sm text-gray-900">{task.title}</span>
      <span className={`rounded px-2 py-0.5 text-xs ${statusColors[task.status] || statusColors.TODO}`}>
        {task.status.replace("_", " ")}
      </span>
      <span className={`rounded px-2 py-0.5 text-xs ${priorityColors[task.priority] || priorityColors.MEDIUM}`}>
        {task.priority.toLowerCase()}
      </span>
      {task.assignee && (
        <div
          className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-medium text-white"
          title={task.assignee.name || task.assignee.email}
        >
          {(task.assignee.name || task.assignee.email).charAt(0).toUpperCase()}
        </div>
      )}

      {/* Sprint actions */}
      <div className="relative" onClick={e => e.stopPropagation()}>
        {onRemoveFromSprint && (
          <button
            onClick={onRemoveFromSprint}
            className="text-xs text-gray-400 opacity-0 hover:text-red-500 group-hover:opacity-100"
          >
            Remove
          </button>
        )}
        {onMoveToSprint && (sprints?.length || activeSprint) && (
          <>
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="text-xs text-blue-600 opacity-0 hover:text-blue-700 group-hover:opacity-100"
            >
              Add to Sprint
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full z-10 mt-1 min-w-[150px] rounded-lg border border-gray-200 bg-white shadow-lg">
                {activeSprint && (
                  <button
                    onClick={() => {
                      onMoveToSprint(task.id, activeSprint.id);
                      setShowMenu(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50"
                  >
                    <Play className="h-3 w-3 text-blue-500" />
                    {activeSprint.name} (Active)
                  </button>
                )}
                {sprints?.map(sprint => (
                  <button
                    key={sprint.id}
                    onClick={() => {
                      onMoveToSprint(task.id, sprint.id);
                      setShowMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                  >
                    {sprint.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function CreateSprintModal({
  projectId,
  onClose,
  onCreated,
}: {
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(Routes.api.projectSprints(projectId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, goal, startDate, endDate }),
      });
      const data = await res.json();
      if (data.success) {
        onCreated();
      }
    } catch (error) {
      console.error("Failed to create sprint:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6">
        <h2 className="mb-4 text-xl font-bold text-gray-900">Create Sprint</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Sprint Name *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Sprint 1"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              <Target className="mr-1 inline h-4 w-4" />
              Sprint Goal
            </label>
            <textarea
              value={goal}
              onChange={e => setGoal(e.target.value)}
              placeholder="What do you want to achieve?"
              rows={2}
              className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Create Sprint"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
