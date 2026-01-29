"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCard } from "./TaskCard";
import { TaskModal } from "./TaskModal";
import { Plus } from "lucide-react";

export interface Task {
  id: string;
  key: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  type: string;
  order: number;
  columnId: string;
  dueDate?: string | null;
  assignee?: { id: string; name: string; email: string; image: string | null } | null;
  reporter?: { id: string; name: string; email: string; image: string | null } | null;
  _count?: { comments: number; subtasks: number };
}

export interface Column {
  id: string;
  name: string;
  order: number;
  color: string | null;
  tasks: Task[];
}

export interface Board {
  id: string;
  name: string;
  type: string;
  project: { id: string; name: string; key: string };
  columns: Column[];
}

interface Member {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

interface KanbanBoardProps {
  board: Board;
  members?: Member[];
  onTaskMove: (taskId: string, newColumnId: string, newOrder: number) => Promise<void>;
  onTaskCreate: (columnId: string, title: string) => Promise<Task | null>;
  onTaskUpdate: (taskId: string, data: Partial<Task>) => Promise<void>;
  onRefresh: () => void;
}

export function KanbanBoard({ board, members = [], onTaskMove, onTaskCreate, onTaskUpdate, onRefresh }: KanbanBoardProps) {
  const [columns, setColumns] = useState<Column[]>(board.columns);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const findColumn = (id: string) => {
    return columns.find((col) => col.id === id || col.tasks.some((task) => task.id === id));
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const activeColumn = findColumn(active.id as string);
    if (activeColumn) {
      const task = activeColumn.tasks.find((t) => t.id === active.id);
      setActiveTask(task || null);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeColumn = findColumn(activeId);
    const overColumn = findColumn(overId) || columns.find((col) => col.id === overId);

    if (!activeColumn || !overColumn || activeColumn.id === overColumn.id) {
      return;
    }

    setColumns((prev) => {
      const activeTask = activeColumn.tasks.find((t) => t.id === activeId);
      if (!activeTask) return prev;

      return prev.map((col) => {
        if (col.id === activeColumn.id) {
          return {
            ...col,
            tasks: col.tasks.filter((t) => t.id !== activeId),
          };
        }
        if (col.id === overColumn.id) {
          const overIndex = col.tasks.findIndex((t) => t.id === overId);
          const newTasks = [...col.tasks];
          if (overIndex >= 0) {
            newTasks.splice(overIndex, 0, { ...activeTask, columnId: col.id });
          } else {
            newTasks.push({ ...activeTask, columnId: col.id });
          }
          return { ...col, tasks: newTasks };
        }
        return col;
      });
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeColumn = findColumn(activeId);
    if (!activeColumn) return;

    const taskIndex = activeColumn.tasks.findIndex((t) => t.id === activeId);
    if (taskIndex === -1) return;

    // Update order and persist
    await onTaskMove(activeId, activeColumn.id, taskIndex);
  };

  const handleQuickCreate = async (columnId: string, title: string) => {
    const newTask = await onTaskCreate(columnId, title);
    if (newTask) {
      setColumns((prev) =>
        prev.map((col) =>
          col.id === columnId ? { ...col, tasks: [...col.tasks, newTask] } : col
        )
      );
    }
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleTaskSave = async (data: Partial<Task>) => {
    if (!selectedTask) return;
    await onTaskUpdate(selectedTask.id, data);
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        tasks: col.tasks.map((t) =>
          t.id === selectedTask.id ? { ...t, ...data } : t
        ),
      }))
    );
  };

  const handleColumnUpdate = async (columnId: string, data: { name?: string; color?: string }) => {
    try {
      const res = await fetch(`/api/columns/${columnId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success) {
        setColumns((prev) =>
          prev.map((col) =>
            col.id === columnId ? { ...col, ...data } : col
          )
        );
      }
    } catch (error) {
      console.error("Failed to update column:", error);
    }
  };

  const handleColumnDelete = async (columnId: string) => {
    const column = columns.find((c) => c.id === columnId);
    if (!column) return;

    // If column has tasks, ask where to move them
    if (column.tasks.length > 0) {
      const otherColumns = columns.filter((c) => c.id !== columnId);
      if (otherColumns.length === 0) {
        alert("Cannot delete the only column with tasks.");
        return;
      }
      
      const targetName = prompt(
        `Column has ${column.tasks.length} task(s). Enter the name of the column to move them to:\n${otherColumns.map((c) => `- ${c.name}`).join("\n")}`
      );
      if (!targetName) return;
      
      const targetColumn = otherColumns.find(
        (c) => c.name.toLowerCase() === targetName.toLowerCase()
      );
      if (!targetColumn) {
        alert("Column not found. Deletion cancelled.");
        return;
      }

      try {
        const res = await fetch(`/api/columns/${columnId}?moveTo=${targetColumn.id}`, {
          method: "DELETE",
        });
        const result = await res.json();
        if (result.success) {
          // Refresh to get updated task positions
          onRefresh();
        }
      } catch (error) {
        console.error("Failed to delete column:", error);
      }
    } else {
      // No tasks, just delete
      try {
        const res = await fetch(`/api/columns/${columnId}`, {
          method: "DELETE",
        });
        const result = await res.json();
        if (result.success) {
          setColumns((prev) => prev.filter((c) => c.id !== columnId));
        }
      } catch (error) {
        console.error("Failed to delete column:", error);
      }
    }
  };

  const handleAddColumn = async () => {
    const name = prompt("Enter column name:");
    if (!name) return;

    try {
      const res = await fetch(`/api/boards/${board.id}/columns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (data.success) {
        setColumns((prev) => [...prev, { ...data.data, tasks: [] }]);
      }
    } catch (error) {
      console.error("Failed to create column:", error);
    }
  };

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 p-6 overflow-x-auto min-h-[calc(100vh-180px)]">
          {columns.map((column) => (
            <SortableContext
              key={column.id}
              items={column.tasks.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <KanbanColumn
                column={column}
                onTaskClick={handleTaskClick}
                onQuickCreate={handleQuickCreate}
                onColumnUpdate={handleColumnUpdate}
                onColumnDelete={handleColumnDelete}
              />
            </SortableContext>
          ))}

          {/* Add Column Button */}
          <button
            onClick={handleAddColumn}
            className="w-80 h-fit bg-gray-100/50 border-2 border-dashed border-gray-200 rounded-xl p-4 text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-colors flex-shrink-0 flex flex-col items-center justify-center"
          >
            <Plus className="w-5 h-5 mb-1" />
            <span className="text-sm">Add Column</span>
          </button>
        </div>

        <DragOverlay>
          {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
        </DragOverlay>
      </DndContext>

      {/* Task Detail Modal */}
      <TaskModal
        task={selectedTask}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTask(null);
        }}
        onSave={handleTaskSave}
        projectKey={board.project.key}
        members={members}
      />
    </>
  );
}
