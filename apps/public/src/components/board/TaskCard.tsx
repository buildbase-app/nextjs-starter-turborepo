"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MessageSquare, GitBranch } from "lucide-react";
import type { Task } from "./KanbanBoard";

interface TaskCardProps {
  task: Task;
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

export function TaskCard({ task, onClick, isOverlay }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`bg-white rounded-lg p-3 shadow-sm border border-gray-200 cursor-pointer select-none
        ${isDragging ? "opacity-50" : ""}
        ${isOverlay ? "shadow-lg rotate-2" : "hover:shadow-md hover:border-blue-300"}
        transition-shadow
      `}
    >
      {/* Header: Key + Priority */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-xs font-mono text-gray-500">{task.key}</span>
        <span
          className={`text-xs px-1.5 py-0.5 rounded border ${
            priorityColors[task.priority] || priorityColors.MEDIUM
          }`}
        >
          {task.priority.toLowerCase()}
        </span>
      </div>

      {/* Title */}
      <h4 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2">
        {task.title}
      </h4>

      {/* Footer: Type + Assignee + Counts */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">
            {typeIcons[task.type] || "✓"} {task.type.toLowerCase()}
          </span>
          {task._count && (
            <>
              {task._count.comments > 0 && (
                <span className="flex items-center gap-0.5 text-xs text-gray-400">
                  <MessageSquare className="w-3 h-3" />
                  {task._count.comments}
                </span>
              )}
              {task._count.subtasks > 0 && (
                <span className="flex items-center gap-0.5 text-xs text-gray-400">
                  <GitBranch className="w-3 h-3" />
                  {task._count.subtasks}
                </span>
              )}
            </>
          )}
        </div>
        {task.assignee && (
          <div
            className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white"
            title={task.assignee.name || task.assignee.email}
          >
            {(task.assignee.name || task.assignee.email).charAt(0).toUpperCase()}
          </div>
        )}
      </div>
    </div>
  );
}
