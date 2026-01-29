"use client";

import { useState, useRef, useEffect } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { TaskCard } from "./TaskCard";
import { Plus, MoreHorizontal, Pencil, Trash2, Palette, X, Check } from "lucide-react";
import type { Column, Task, Label } from "./types";

const COLUMN_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f43f5e",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#0ea5e9",
  "#3b82f6",
  "#6b7280",
];

interface KanbanColumnProps {
  column: Column;
  labels?: Label[];
  onTaskClick: (task: Task) => void;
  onQuickCreate: (columnId: string, title: string) => void;
  onColumnUpdate?: (columnId: string, data: { name?: string; color?: string }) => Promise<void>;
  onColumnDelete?: (columnId: string) => Promise<void>;
}

export function KanbanColumn({
  column,
  labels = [],
  onTaskClick,
  onQuickCreate,
  onColumnUpdate,
  onColumnDelete,
}: KanbanColumnProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(column.name);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
      if (colorRef.current && !colorRef.current.contains(e.target as Node)) {
        setShowColorPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isEditing && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [isEditing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskTitle.trim()) {
      onQuickCreate(column.id, newTaskTitle.trim());
      setNewTaskTitle("");
      setIsCreating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsCreating(false);
      setNewTaskTitle("");
    }
  };

  const handleRename = async () => {
    if (editName.trim() && editName !== column.name && onColumnUpdate) {
      await onColumnUpdate(column.id, { name: editName.trim() });
    }
    setIsEditing(false);
  };

  const handleColorChange = async (color: string) => {
    if (onColumnUpdate) {
      await onColumnUpdate(column.id, { color });
    }
    setShowColorPicker(false);
  };

  const handleDelete = async () => {
    if (onColumnDelete) {
      setIsDeleting(true);
      try {
        await onColumnDelete(column.id);
      } finally {
        setIsDeleting(false);
        setShowMenu(false);
      }
    }
  };

  return (
    <div
      ref={setNodeRef}
      className={`flex max-h-[calc(100vh-220px)] w-80 flex-shrink-0 flex-col rounded-xl bg-gray-100 p-4 ${
        isOver ? "ring-2 ring-inset ring-blue-400" : ""
      }`}
    >
      {/* Column Header */}
      <div className="mb-4 flex flex-shrink-0 items-center justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {column.color && (
            <div className="h-3 w-3 flex-shrink-0 rounded-full" style={{ backgroundColor: column.color }} />
          )}
          {isEditing ? (
            <div className="flex flex-1 items-center gap-1">
              <input
                ref={editInputRef}
                type="text"
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onBlur={handleRename}
                onKeyDown={e => {
                  if (e.key === "Enter") handleRename();
                  if (e.key === "Escape") {
                    setEditName(column.name);
                    setIsEditing(false);
                  }
                }}
                className="flex-1 rounded border border-blue-500 px-2 py-1 text-sm font-medium text-gray-900 focus:outline-none"
              />
              <button onClick={handleRename} className="rounded p-1 text-green-600 hover:bg-green-100">
                <Check className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setEditName(column.name);
                  setIsEditing(false);
                }}
                className="rounded p-1 text-gray-400 hover:bg-gray-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <h3 className="truncate font-medium text-gray-900">{column.name}</h3>
              <span className="flex-shrink-0 rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-500">
                {column.tasks.length}
              </span>
            </>
          )}
        </div>
        {!isEditing && (
          <div className="flex flex-shrink-0 items-center gap-1">
            <button
              onClick={() => setIsCreating(true)}
              className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
            >
              <Plus className="h-4 w-4" />
            </button>
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {showMenu && (
                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border border-gray-200 bg-white shadow-lg">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      setIsEditing(true);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <Pencil className="h-4 w-4" />
                    Rename
                  </button>
                  <div ref={colorRef} className="relative">
                    <button
                      onClick={() => setShowColorPicker(!showColorPicker)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <Palette className="h-4 w-4" />
                      Change color
                    </button>
                    {showColorPicker && (
                      <div className="absolute left-full top-0 z-30 ml-1 rounded-lg border border-gray-200 bg-white p-2 shadow-lg">
                        <div className="grid grid-cols-4 gap-1">
                          {COLUMN_COLORS.map(color => (
                            <button
                              key={color}
                              onClick={() => handleColorChange(color)}
                              className={`h-6 w-6 rounded-full border-2 transition-all ${
                                column.color === color
                                  ? "scale-110 border-gray-900"
                                  : "border-transparent hover:scale-110"
                              }`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                          <button
                            onClick={() => handleColorChange("")}
                            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 bg-gray-200 ${
                              !column.color ? "border-gray-900" : "border-transparent"
                            }`}
                          >
                            <X className="h-3 w-3 text-gray-500" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <hr className="my-1 border-gray-100" />
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    {isDeleting ? "Deleting..." : column.tasks.length > 0 ? "Delete (has tasks)" : "Delete"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tasks */}
      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        <SortableContext items={column.tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {column.tasks.map(task => (
            <TaskCard key={task.id} task={task} labels={labels} onClick={() => onTaskClick(task)} />
          ))}
        </SortableContext>
      </div>

      {/* Quick Create Form */}
      {isCreating ? (
        <form onSubmit={handleSubmit} className="mt-3 flex-shrink-0">
          <input
            type="text"
            value={newTaskTitle}
            onChange={e => setNewTaskTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            placeholder="What needs to be done?"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="mt-2 flex gap-2">
            <button type="submit" className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700">
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setNewTaskTitle("");
              }}
              className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setIsCreating(true)}
          className="mt-3 w-full flex-shrink-0 rounded-lg py-2 text-sm text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-700"
        >
          + Add task
        </button>
      )}
    </div>
  );
}
