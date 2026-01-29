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
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCard } from "./TaskCard";
import { TaskModal } from "./TaskModal";
import { Plus } from "lucide-react";
import { Routes } from "@/data/routes";
import type { Board, Column, Task, Member, Label } from "./types";

interface KanbanBoardProps {
  board: Board;
  members?: Member[];
  labels?: Label[];
  currentUserId?: string;
  onTaskMove: (taskId: string, newColumnId: string, newOrder: number) => Promise<void>;
  onTaskCreate: (columnId: string, title: string) => Promise<Task | null>;
  onTaskUpdate: (taskId: string, data: Partial<Task>) => Promise<void>;
  onRefresh: () => void;
}

export function KanbanBoard({
  board,
  members = [],
  labels = [],
  currentUserId,
  onTaskMove,
  onTaskCreate,
  onTaskUpdate,
  onRefresh,
}: KanbanBoardProps) {
  const [columns, setColumns] = useState<Column[]>(board.columns);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const findColumn = (id: string) => {
    return columns.find(col => col.id === id || col.tasks.some(task => task.id === id));
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const activeColumn = findColumn(active.id as string);
    if (activeColumn) {
      const task = activeColumn.tasks.find(t => t.id === active.id);
      setActiveTask(task || null);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeColumn = findColumn(activeId);
    const overColumn = findColumn(overId) || columns.find(col => col.id === overId);

    if (!activeColumn || !overColumn || activeColumn.id === overColumn.id) {
      return;
    }

    setColumns(prev => {
      const activeTask = activeColumn.tasks.find(t => t.id === activeId);
      if (!activeTask) return prev;

      return prev.map(col => {
        if (col.id === activeColumn.id) {
          return { ...col, tasks: col.tasks.filter(t => t.id !== activeId) };
        }
        if (col.id === overColumn.id) {
          const overIndex = col.tasks.findIndex(t => t.id === overId);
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
    const activeColumn = findColumn(activeId);
    if (!activeColumn) return;

    const taskIndex = activeColumn.tasks.findIndex(t => t.id === activeId);
    if (taskIndex === -1) return;

    await onTaskMove(activeId, activeColumn.id, taskIndex);
  };

  const handleQuickCreate = async (columnId: string, title: string) => {
    const newTask = await onTaskCreate(columnId, title);
    if (newTask) {
      setColumns(prev => prev.map(col => (col.id === columnId ? { ...col, tasks: [...col.tasks, newTask] } : col)));
    }
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleTaskSave = async (data: Partial<Task>) => {
    if (!selectedTask) return;
    await onTaskUpdate(selectedTask.id, data);
    setColumns(prev =>
      prev.map(col => ({
        ...col,
        tasks: col.tasks.map(t => (t.id === selectedTask.id ? { ...t, ...data } : t)),
      }))
    );
  };

  const handleColumnUpdate = async (columnId: string, data: { name?: string; color?: string }) => {
    try {
      const res = await fetch(Routes.api.columns(columnId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success) {
        setColumns(prev => prev.map(col => (col.id === columnId ? { ...col, ...data } : col)));
      }
    } catch (error) {
      console.error("Failed to update column:", error);
    }
  };

  const handleColumnDelete = async (columnId: string) => {
    const column = columns.find(c => c.id === columnId);
    if (!column) return;

    if (column.tasks.length > 0) {
      const otherColumns = columns.filter(c => c.id !== columnId);
      if (otherColumns.length === 0) {
        alert("Cannot delete the only column with tasks.");
        return;
      }

      const targetName = prompt(
        `Column has ${column.tasks.length} task(s). Enter column name to move tasks to:\n${otherColumns.map(c => `- ${c.name}`).join("\n")}`
      );
      if (!targetName) return;

      const targetColumn = otherColumns.find(c => c.name.toLowerCase() === targetName.toLowerCase());
      if (!targetColumn) {
        alert("Column not found. Deletion cancelled.");
        return;
      }

      try {
        const res = await fetch(`${Routes.api.columns(columnId)}?moveTo=${targetColumn.id}`, {
          method: "DELETE",
        });
        const result = await res.json();
        if (result.success) {
          onRefresh();
        }
      } catch (error) {
        console.error("Failed to delete column:", error);
      }
    } else {
      try {
        const res = await fetch(Routes.api.columns(columnId), { method: "DELETE" });
        const result = await res.json();
        if (result.success) {
          setColumns(prev => prev.filter(c => c.id !== columnId));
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
      const res = await fetch(Routes.api.boardColumns(board.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (data.success) {
        setColumns(prev => [...prev, { ...data.data, tasks: [] }]);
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
        <div className="flex min-h-[calc(100vh-180px)] gap-4 overflow-x-auto p-6">
          {columns.map(column => (
            <SortableContext key={column.id} items={column.tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
              <KanbanColumn
                column={column}
                labels={labels}
                onTaskClick={handleTaskClick}
                onQuickCreate={handleQuickCreate}
                onColumnUpdate={handleColumnUpdate}
                onColumnDelete={handleColumnDelete}
              />
            </SortableContext>
          ))}

          <button
            onClick={handleAddColumn}
            className="flex h-fit w-80 flex-shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-100/50 p-4 text-gray-400 transition-colors hover:border-gray-300 hover:text-gray-600"
          >
            <Plus className="mb-1 h-5 w-5" />
            <span className="text-sm">Add Column</span>
          </button>
        </div>

        <DragOverlay>{activeTask ? <TaskCard task={activeTask} labels={labels} isOverlay /> : null}</DragOverlay>
      </DndContext>

      <TaskModal
        task={selectedTask}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTask(null);
        }}
        onSave={handleTaskSave}
        projectKey={board.project?.key || ""}
        members={members}
        labels={labels}
        currentUserId={currentUserId}
      />
    </>
  );
}
