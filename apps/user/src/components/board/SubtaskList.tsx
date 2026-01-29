"use client";

import { useState, useRef, useEffect } from "react";
import { Check, Plus, Trash2 } from "lucide-react";

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  position: number;
  taskId: string;
}

interface SubtaskListProps {
  taskId: string;
  subtasks: Subtask[];
  onSubtasksChange?: (subtasks: Subtask[]) => void;
}

export function SubtaskList({ taskId, subtasks: initialSubtasks, onSubtasksChange }: SubtaskListProps) {
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialSubtasks);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync with parent when initialSubtasks changes
  useEffect(() => {
    setSubtasks(initialSubtasks);
  }, [initialSubtasks]);

  // Notify parent of changes
  const updateSubtasks = (newSubtasks: Subtask[]) => {
    setSubtasks(newSubtasks);
    onSubtasksChange?.(newSubtasks);
  };

  // Calculate progress
  const completedCount = subtasks.filter(s => s.completed).length;
  const totalCount = subtasks.length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  // Toggle subtask completion
  const handleToggle = async (subtaskId: string) => {
    const subtask = subtasks.find(s => s.id === subtaskId);
    if (!subtask) return;

    const newCompleted = !subtask.completed;

    // Optimistic update
    const updatedSubtasks = subtasks.map(s => (s.id === subtaskId ? { ...s, completed: newCompleted } : s));
    updateSubtasks(updatedSubtasks);

    try {
      const res = await fetch(`/api/subtasks/${subtaskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: newCompleted }),
      });

      const data = await res.json();
      if (!data.success) {
        // Revert on failure
        updateSubtasks(subtasks);
        console.error("Failed to toggle subtask:", data.message);
      }
    } catch (error) {
      // Revert on error
      updateSubtasks(subtasks);
      console.error("Failed to toggle subtask:", error);
    }
  };

  // Add new subtask
  const handleAddSubtask = async () => {
    const title = newSubtaskTitle.trim();
    if (!title || isAdding) return;

    setIsAdding(true);

    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });

      const data = await res.json();
      if (data.success) {
        updateSubtasks([...subtasks, data.data]);
        setNewSubtaskTitle("");
        // Keep focus on input for rapid entry
        inputRef.current?.focus();
      } else {
        console.error("Failed to add subtask:", data.message);
      }
    } catch (error) {
      console.error("Failed to add subtask:", error);
    } finally {
      setIsAdding(false);
    }
  };

  // Handle Enter key in input
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddSubtask();
    } else if (e.key === "Escape") {
      setNewSubtaskTitle("");
      inputRef.current?.blur();
    }
  };

  // Delete subtask
  const handleDelete = async (subtaskId: string) => {
    if (deletingId) return;

    setDeletingId(subtaskId);

    // Optimistic update
    const updatedSubtasks = subtasks.filter(s => s.id !== subtaskId);
    const originalSubtasks = subtasks;
    updateSubtasks(updatedSubtasks);

    try {
      const res = await fetch(`/api/subtasks/${subtaskId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!data.success) {
        // Revert on failure
        updateSubtasks(originalSubtasks);
        console.error("Failed to delete subtask:", data.message);
      }
    } catch (error) {
      // Revert on error
      updateSubtasks(originalSubtasks);
      console.error("Failed to delete subtask:", error);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Progress Header */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">
            {completedCount}/{totalCount} completed
          </span>
          <span className="text-xs text-gray-400">{Math.round(progressPercent)}%</span>
        </div>
      )}

      {/* Progress Bar */}
      {totalCount > 0 && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full bg-green-500 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
        </div>
      )}

      {/* Subtasks List */}
      <div className="space-y-1">
        {subtasks.map(subtask => (
          <div
            key={subtask.id}
            className="group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-gray-50"
          >
            {/* Checkbox */}
            <button
              onClick={() => handleToggle(subtask.id)}
              className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 transition-colors ${
                subtask.completed
                  ? "border-green-500 bg-green-500 text-white"
                  : "border-gray-300 hover:border-green-400"
              }`}
              aria-label={subtask.completed ? "Mark as incomplete" : "Mark as complete"}
            >
              {subtask.completed && <Check className="h-3 w-3" />}
            </button>

            {/* Title */}
            <span className={`flex-1 text-sm ${subtask.completed ? "text-gray-400 line-through" : "text-gray-900"}`}>
              {subtask.title}
            </span>

            {/* Delete Button (visible on hover) */}
            <button
              onClick={() => handleDelete(subtask.id)}
              disabled={deletingId === subtask.id}
              className="flex-shrink-0 rounded p-1 text-gray-400 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-500 disabled:opacity-50 group-hover:opacity-100"
              aria-label="Delete subtask"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add Subtask Input */}
      <div className="flex items-center gap-2">
        <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center">
          <Plus className="h-4 w-4 text-gray-400" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={newSubtaskTitle}
          onChange={e => setNewSubtaskTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a subtask..."
          disabled={isAdding}
          className="flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-gray-200 focus:bg-gray-50 focus:outline-none disabled:opacity-50"
        />
        {newSubtaskTitle.trim() && (
          <button
            onClick={handleAddSubtask}
            disabled={isAdding}
            className="flex-shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            {isAdding ? "Adding..." : "Add"}
          </button>
        )}
      </div>
    </div>
  );
}
