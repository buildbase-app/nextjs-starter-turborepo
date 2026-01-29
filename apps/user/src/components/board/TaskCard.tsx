"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MessageSquare, Calendar } from "lucide-react";
import type { Task, Label } from "./types";

interface TaskCardProps {
  task: Task;
  labels?: Label[];
  onClick?: () => void;
  isOverlay?: boolean;
}

const priorityColors: Record<string, string> = {
  HIGHEST: "bg-red-100 text-red-700 border-red-200",
  HIGH: "bg-orange-100 text-orange-700 border-orange-200",
  MEDIUM: "bg-yellow-100 text-yellow-700 border-yellow-200",
  LOW: "bg-green-100 text-green-700 border-green-200",
  LOWEST: "bg-gray-100 text-gray-600 border-gray-200",
};

const typeIcons: Record<string, string> = {
  EPIC: "⚡",
  STORY: "📖",
  TASK: "✓",
  BUG: "🐛",
  SUBTASK: "↳",
};

export function TaskCard({ task, labels = [], onClick, isOverlay }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const taskLabels = labels.filter(l => task.labelIds?.includes(l.id));
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`cursor-pointer select-none rounded-lg border border-gray-200 bg-white p-3 shadow-sm ${isDragging ? "opacity-50" : ""} ${isOverlay ? "rotate-2 shadow-lg" : "hover:border-blue-300 hover:shadow-md"} transition-shadow`}
    >
      {/* Labels */}
      {taskLabels.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {taskLabels.slice(0, 3).map(label => (
            <span
              key={label.id}
              className="rounded px-1.5 py-0.5 text-xs text-white"
              style={{ backgroundColor: label.color }}
            >
              {label.name}
            </span>
          ))}
          {taskLabels.length > 3 && (
            <span className="rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-600">+{taskLabels.length - 3}</span>
          )}
        </div>
      )}

      {/* Header: Key + Priority */}
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="font-mono text-xs text-gray-500">{task.key}</span>
        <span
          className={`rounded border px-1.5 py-0.5 text-xs ${priorityColors[task.priority] || priorityColors.MEDIUM}`}
        >
          {task.priority.toLowerCase()}
        </span>
      </div>

      {/* Title */}
      <h4 className="mb-2 line-clamp-2 text-sm font-medium text-gray-900">{task.title}</h4>

      {/* Footer: Type + Assignee + Counts */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">
            {typeIcons[task.type] || "✓"} {task.type.toLowerCase()}
          </span>
          {task._count?.comments && task._count.comments > 0 && (
            <span className="flex items-center gap-0.5 text-xs text-gray-400">
              <MessageSquare className="h-3 w-3" />
              {task._count.comments}
            </span>
          )}
          {task._subtaskProgress && task._subtaskProgress.total > 0 && (
            <span
              className={`flex items-center gap-0.5 text-xs ${task._subtaskProgress.completed === task._subtaskProgress.total ? "text-green-500" : "text-gray-400"}`}
              title={`${task._subtaskProgress.completed} of ${task._subtaskProgress.total} subtasks completed`}
            >
              {task._subtaskProgress.completed}/{task._subtaskProgress.total} ✓
            </span>
          )}
          {task.dueDate && (
            <span className={`flex items-center gap-0.5 text-xs ${isOverdue ? "text-red-500" : "text-gray-400"}`}>
              <Calendar className="h-3 w-3" />
              {new Date(task.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          )}
        </div>
        {task.assignee && (
          <div
            className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-medium text-white"
            title={task.assignee.name || task.assignee.email}
          >
            {(task.assignee.name || task.assignee.email).charAt(0).toUpperCase()}
          </div>
        )}
      </div>
    </div>
  );
}
