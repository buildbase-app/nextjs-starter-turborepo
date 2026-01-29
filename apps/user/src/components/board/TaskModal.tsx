"use client";

import { useState, useEffect, useRef } from "react";
import { X, Calendar, User, Flag, Tag, MessageSquare, Paperclip, Check, ChevronDown } from "lucide-react";
import type { Task, Member, Label } from "./types";

interface TaskModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Task>) => Promise<void>;
  projectKey: string;
  members?: Member[];
  labels?: Label[];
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

export function TaskModal({ task, isOpen, onClose, onSave, projectKey, members = [], labels = [] }: TaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [type, setType] = useState("TASK");
  const [status, setStatus] = useState("TODO");
  const [assigneeId, setAssigneeId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<string>("");
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [showAssigneePicker, setShowAssigneePicker] = useState(false);
  const [showLabelPicker, setShowLabelPicker] = useState(false);

  const assigneeRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || "");
      setPriority(task.priority);
      setType(task.type);
      setStatus(task.status);
      setAssigneeId(task.assignee?.id || null);
      setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "");
      setSelectedLabelIds(task.labelIds || []);
    }
  }, [task]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (assigneeRef.current && !assigneeRef.current.contains(e.target as Node)) {
        setShowAssigneePicker(false);
      }
      if (labelRef.current && !labelRef.current.contains(e.target as Node)) {
        setShowLabelPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isOpen || !task) return null;

  const selectedAssignee = members.find(m => m.id === assigneeId);
  const selectedLabels = labels.filter(l => selectedLabelIds.includes(l.id));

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
        labelIds: selectedLabelIds,
      } as Partial<Task>);
      onClose();
    } catch (error) {
      console.error("Failed to save task:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabelIds(prev => (prev.includes(labelId) ? prev.filter(id => id !== labelId) : [...prev, labelId]));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-20">
      <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <span className="rounded bg-gray-100 px-2 py-1 font-mono text-sm text-gray-500">{task.key}</span>
            <select
              value={type}
              onChange={e => setType(e.target.value)}
              className="cursor-pointer border-0 bg-transparent text-sm text-gray-600 hover:text-gray-900"
            >
              {types.map(t => (
                <option key={t} value={t}>
                  {t.charAt(0) + t.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="grid grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="col-span-2 space-y-4">
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full border-0 p-0 text-xl font-semibold text-gray-900 focus:outline-none focus:ring-0"
                placeholder="Task title"
              />

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  rows={6}
                  className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Add a description..."
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <MessageSquare className="h-4 w-4" />
                  Comments
                </label>
                <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                  No comments yet. Comments will appear here.
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Status */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {statuses.map(s => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Flag className="h-4 w-4" />
                  Priority
                </label>
                <div className="flex gap-1">
                  {priorities.map(p => (
                    <button
                      key={p}
                      onClick={() => setPriority(p)}
                      className={`flex-1 rounded-lg border px-2 py-1.5 text-xs transition-all ${
                        priority === p
                          ? "border-gray-900 bg-gray-900 text-white"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}
                      title={p.charAt(0) + p.slice(1).toLowerCase()}
                    >
                      <div className={`mx-auto h-2 w-2 rounded-full ${priorityColors[p]}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Assignee */}
              <div ref={assigneeRef} className="relative">
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <User className="h-4 w-4" />
                  Assignee
                </label>
                <button
                  onClick={() => setShowAssigneePicker(!showAssigneePicker)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 transition-colors hover:border-gray-300"
                >
                  {selectedAssignee ? (
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-medium text-white">
                        {(selectedAssignee.name || selectedAssignee.email).charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm text-gray-700">{selectedAssignee.name || selectedAssignee.email}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">Unassigned</span>
                  )}
                  <ChevronDown className="h-4 w-4 text-gray-400" />
                </button>

                {showAssigneePicker && (
                  <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                    <button
                      onClick={() => {
                        setAssigneeId(null);
                        setShowAssigneePicker(false);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:bg-gray-50"
                    >
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200">
                        <X className="h-3 w-3 text-gray-400" />
                      </div>
                      Unassigned
                    </button>
                    {members.map(member => (
                      <button
                        key={member.id}
                        onClick={() => {
                          setAssigneeId(member.id);
                          setShowAssigneePicker(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 hover:bg-gray-50"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-medium text-white">
                            {(member.name || member.email).charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm text-gray-700">{member.name || member.email}</span>
                        </div>
                        {assigneeId === member.id && <Check className="h-4 w-4 text-blue-600" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Labels */}
              <div ref={labelRef} className="relative">
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Tag className="h-4 w-4" />
                  Labels
                </label>
                <button
                  onClick={() => setShowLabelPicker(!showLabelPicker)}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 transition-colors hover:border-gray-300"
                >
                  {selectedLabels.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {selectedLabels.map(label => (
                        <span
                          key={label.id}
                          className="rounded px-1.5 py-0.5 text-xs text-white"
                          style={{ backgroundColor: label.color }}
                        >
                          {label.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">Add labels</span>
                  )}
                  <ChevronDown className="h-4 w-4 flex-shrink-0 text-gray-400" />
                </button>

                {showLabelPicker && (
                  <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                    {labels.length === 0 ? (
                      <div className="px-3 py-2 text-sm text-gray-500">No labels yet</div>
                    ) : (
                      labels.map(label => (
                        <button
                          key={label.id}
                          onClick={() => toggleLabel(label.id)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 hover:bg-gray-50"
                        >
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded" style={{ backgroundColor: label.color }} />
                            <span className="text-sm text-gray-700">{label.name}</span>
                          </div>
                          {selectedLabelIds.includes(label.id) && <Check className="h-4 w-4 text-blue-600" />}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Due Date */}
              <div className="relative">
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Calendar className="h-4 w-4" />
                  Due Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {dueDate && (
                    <button
                      onClick={() => setDueDate("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Attachments */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Paperclip className="h-4 w-4" />
                  Attachments
                </label>
                <button className="w-full rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm text-gray-500 hover:border-gray-400 hover:text-gray-600">
                  + Attach files
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between rounded-b-xl border-t border-gray-200 bg-gray-50 p-4">
          <div className="text-xs text-gray-500">
            Created by {task.reporter?.name || task.reporter?.email || "Unknown"}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-200">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
