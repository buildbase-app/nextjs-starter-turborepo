"use client";

import { useState, useEffect, useRef } from "react";
import { X, Calendar, User, Flag, Tag, MessageSquare, Paperclip, Check, ChevronDown } from "lucide-react";
import type { Task } from "./KanbanBoard";

interface Member {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

interface TaskModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Task>) => Promise<void>;
  projectKey: string;
  members?: Member[];
}

const priorities = ["HIGHEST", "HIGH", "MEDIUM", "LOW", "LOWEST"];
const types = ["EPIC", "STORY", "TASK", "BUG", "SUBTASK"];
const statuses = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];

const priorityColors: Record<string, string> = {
  HIGHEST: "bg-red-500",
  HIGH: "bg-orange-500",
  MEDIUM: "bg-yellow-500",
  LOW: "bg-green-500",
  LOWEST: "bg-gray-400",
};

export function TaskModal({ task, isOpen, onClose, onSave, projectKey, members = [] }: TaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [type, setType] = useState("TASK");
  const [status, setStatus] = useState("TODO");
  const [assigneeId, setAssigneeId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [showAssigneePicker, setShowAssigneePicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  const assigneeRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || "");
      setPriority(task.priority);
      setType(task.type);
      setStatus(task.status);
      setAssigneeId(task.assignee?.id || null);
      setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "");
    }
  }, [task]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (assigneeRef.current && !assigneeRef.current.contains(e.target as Node)) {
        setShowAssigneePicker(false);
      }
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isOpen || !task) return null;

  const selectedAssignee = members.find((m) => m.id === assigneeId);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave({
        title,
        description,
        priority,
        type,
        status,
        assigneeId: assigneeId || undefined,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      } as Partial<Task>);
      onClose();
    } catch (error) {
      console.error("Failed to save task:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-4 pt-20 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-3xl w-full shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <span className="text-sm font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">
              {task.key}
            </span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="text-sm border-0 bg-transparent text-gray-600 cursor-pointer hover:text-gray-900"
            >
              {types.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0) + t.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="grid grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="col-span-2 space-y-4">
              {/* Title */}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-xl font-semibold text-gray-900 border-0 p-0 focus:outline-none focus:ring-0"
                placeholder="Task title"
              />

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="Add a description..."
                />
              </div>

              {/* Comments Section */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <MessageSquare className="w-4 h-4" />
                  Comments
                </label>
                <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-500">
                  No comments yet. Comments will appear here.
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {statuses.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <Flag className="w-4 h-4" />
                  Priority
                </label>
                <div className="flex gap-1">
                  {priorities.map((p) => (
                    <button
                      key={p}
                      onClick={() => setPriority(p)}
                      className={`flex-1 px-2 py-1.5 text-xs rounded-lg border transition-all ${
                        priority === p
                          ? "border-gray-900 bg-gray-900 text-white"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}
                      title={p.charAt(0) + p.slice(1).toLowerCase()}
                    >
                      <div className={`w-2 h-2 rounded-full mx-auto ${priorityColors[p]}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Assignee */}
              <div ref={assigneeRef} className="relative">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <User className="w-4 h-4" />
                  Assignee
                </label>
                <button
                  onClick={() => setShowAssigneePicker(!showAssigneePicker)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                >
                  {selectedAssignee ? (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white">
                        {(selectedAssignee.name || selectedAssignee.email).charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm text-gray-700">{selectedAssignee.name || selectedAssignee.email}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">Unassigned</span>
                  )}
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>
                
                {showAssigneePicker && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
                    <button
                      onClick={() => {
                        setAssigneeId(null);
                        setShowAssigneePicker(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:bg-gray-50"
                    >
                      <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center">
                        <X className="w-3 h-3 text-gray-400" />
                      </div>
                      Unassigned
                    </button>
                    {members.map((member) => (
                      <button
                        key={member.id}
                        onClick={() => {
                          setAssigneeId(member.id);
                          setShowAssigneePicker(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 hover:bg-gray-50"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white">
                            {(member.name || member.email).charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm text-gray-700">{member.name || member.email}</span>
                        </div>
                        {assigneeId === member.id && <Check className="w-4 h-4 text-blue-600" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Reporter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Reporter
                </label>
                <div className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg bg-gray-50">
                  {task.reporter ? (
                    <>
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-xs font-medium text-white">
                        {task.reporter.name?.charAt(0) || "?"}
                      </div>
                      <span className="text-sm text-gray-700">{task.reporter.name}</span>
                    </>
                  ) : (
                    <span className="text-sm text-gray-400">Unknown</span>
                  )}
                </div>
              </div>

              {/* Labels */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <Tag className="w-4 h-4" />
                  Labels
                </label>
                <button className="w-full px-3 py-2 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-gray-400 hover:text-gray-600">
                  + Add labels
                </button>
              </div>

              {/* Due Date */}
              <div ref={dateRef} className="relative">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4" />
                  Due Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                  {dueDate && (
                    <button
                      onClick={() => setDueDate("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Attachments */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <Paperclip className="w-4 h-4" />
                  Attachments
                </label>
                <button className="w-full px-3 py-2 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-gray-400 hover:text-gray-600">
                  + Attach files
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <div className="text-xs text-gray-500">
            Created by {task.reporter?.name || "Unknown"}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
