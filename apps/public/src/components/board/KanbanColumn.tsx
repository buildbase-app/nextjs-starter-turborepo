"use client";

import { useState, useRef, useEffect } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { TaskCard } from "./TaskCard";
import { Plus, MoreHorizontal, Pencil, Trash2, Palette, X, Check } from "lucide-react";
import type { Column, Task } from "./KanbanBoard";

const COLUMN_COLORS = [
  "#6366f1", // indigo
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#f43f5e", // rose
  "#ef4444", // red
  "#f97316", // orange
  "#eab308", // yellow
  "#22c55e", // green
  "#14b8a6", // teal
  "#0ea5e9", // sky
  "#3b82f6", // blue
  "#6b7280", // gray
];

interface KanbanColumnProps {
  column: Column;
  onTaskClick: (task: Task) => void;
  onQuickCreate: (columnId: string, title: string) => void;
  onColumnUpdate?: (columnId: string, data: { name?: string; color?: string }) => Promise<void>;
  onColumnDelete?: (columnId: string) => Promise<void>;
}

export function KanbanColumn({ 
  column, 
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

  // Close dropdowns on outside click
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

  // Focus input when editing starts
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
      className={`w-80 bg-gray-100 rounded-xl p-4 flex-shrink-0 flex flex-col max-h-[calc(100vh-220px)] ${
        isOver ? "ring-2 ring-blue-400 ring-inset" : ""
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {column.color && (
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: column.color }}
            />
          )}
          {isEditing ? (
            <div className="flex items-center gap-1 flex-1">
              <input
                ref={editInputRef}
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onBlur={handleRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRename();
                  if (e.key === "Escape") {
                    setEditName(column.name);
                    setIsEditing(false);
                  }
                }}
                className="flex-1 px-2 py-1 text-sm font-medium text-gray-900 border border-blue-500 rounded focus:outline-none"
              />
              <button
                onClick={handleRename}
                className="p-1 text-green-600 hover:bg-green-100 rounded"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setEditName(column.name);
                  setIsEditing(false);
                }}
                className="p-1 text-gray-400 hover:bg-gray-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <h3 className="font-medium text-gray-900 truncate">{column.name}</h3>
              <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full flex-shrink-0">
                {column.tasks.length}
              </span>
            </>
          )}
        </div>
        {!isEditing && (
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={() => setIsCreating(true)}
              className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded"
            >
              <Plus className="w-4 h-4" />
            </button>
            <div ref={menuRef} className="relative">
              <button 
                onClick={() => setShowMenu(!showMenu)}
                className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              
              {showMenu && (
                <div className="absolute top-full right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      setIsEditing(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <Pencil className="w-4 h-4" />
                    Rename
                  </button>
                  <div ref={colorRef} className="relative">
                    <button
                      onClick={() => setShowColorPicker(!showColorPicker)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <Palette className="w-4 h-4" />
                      Change color
                    </button>
                    {showColorPicker && (
                      <div className="absolute left-full top-0 ml-1 p-2 bg-white border border-gray-200 rounded-lg shadow-lg z-30">
                        <div className="grid grid-cols-4 gap-1">
                          {COLUMN_COLORS.map((color) => (
                            <button
                              key={color}
                              onClick={() => handleColorChange(color)}
                              className={`w-6 h-6 rounded-full border-2 transition-all ${
                                column.color === color ? "border-gray-900 scale-110" : "border-transparent hover:scale-110"
                              }`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                          <button
                            onClick={() => handleColorChange("")}
                            className={`w-6 h-6 rounded-full border-2 bg-gray-200 flex items-center justify-center ${
                              !column.color ? "border-gray-900" : "border-transparent"
                            }`}
                          >
                            <X className="w-3 h-3 text-gray-500" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <hr className="my-1 border-gray-100" />
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    {isDeleting ? "Deleting..." : column.tasks.length > 0 ? "Delete (has tasks)" : "Delete"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tasks */}
      <div className="space-y-3 overflow-y-auto flex-1 pr-1">
        <SortableContext
          items={column.tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </SortableContext>
      </div>

      {/* Quick Create Form */}
      {isCreating ? (
        <form onSubmit={handleSubmit} className="mt-3 flex-shrink-0">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            placeholder="What needs to be done?"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex gap-2 mt-2">
            <button
              type="submit"
              className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setNewTaskTitle("");
              }}
              className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setIsCreating(true)}
          className="w-full mt-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors flex-shrink-0"
        >
          + Add task
        </button>
      )}
    </div>
  );
}
