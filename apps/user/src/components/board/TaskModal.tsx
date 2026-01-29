"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Calendar,
  User,
  Flag,
  Tag,
  MessageSquare,
  Paperclip,
  Check,
  ChevronDown,
  Send,
  Pencil,
  Trash2,
  MoreHorizontal,
  Clock,
  Plus,
  Minus,
} from "lucide-react";
import { Routes } from "@/data/routes";
import type { Task, Member, Label } from "./types";

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string | null; email: string; image: string | null };
}

interface Subtask {
  id: string;
  key: string;
  title: string;
  status: string;
  assignee?: { id: string; name: string | null; email: string; image: string | null } | null;
}

interface TaskModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Task>) => Promise<void>;
  projectKey: string;
  members?: Member[];
  labels?: Label[];
  currentUserId?: string;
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

export function TaskModal({
  task,
  isOpen,
  onClose,
  onSave,
  projectKey,
  members = [],
  labels = [],
  currentUserId,
}: TaskModalProps) {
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

  // Comments state
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [commentMenuId, setCommentMenuId] = useState<string | null>(null);

  // Subtasks state
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [showSubtaskForm, setShowSubtaskForm] = useState(false);

  // Time tracking state
  const [estimatedTime, setEstimatedTime] = useState<number>(0);
  const [loggedTime, setLoggedTime] = useState<number>(0);
  const [showLogTimeForm, setShowLogTimeForm] = useState(false);
  const [timeToLog, setTimeToLog] = useState<string>("");

  const assigneeRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const commentMenuRef = useRef<HTMLDivElement>(null);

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
      setEstimatedTime(task.estimatedTime || 0);
      setLoggedTime(task.loggedTime || 0);
      fetchComments(task.id);
      fetchSubtasks(task.id);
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
      if (commentMenuRef.current && !commentMenuRef.current.contains(e.target as Node)) {
        setCommentMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchComments = async (taskId: string) => {
    try {
      const res = await fetch(`${Routes.api.task(taskId)}/comments`);
      const data = await res.json();
      if (data.success) {
        setComments(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch comments:", error);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !task) return;

    setIsAddingComment(true);
    try {
      const res = await fetch(`${Routes.api.task(task.id)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment }),
      });
      const data = await res.json();
      if (data.success) {
        setComments(prev => [...prev, data.data]);
        setNewComment("");
      }
    } catch (error) {
      console.error("Failed to add comment:", error);
    } finally {
      setIsAddingComment(false);
    }
  };

  const handleEditComment = async (commentId: string) => {
    if (!editingContent.trim()) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editingContent }),
      });
      const data = await res.json();
      if (data.success) {
        setComments(prev => prev.map(c => (c.id === commentId ? data.data : c)));
        setEditingCommentId(null);
        setEditingContent("");
      }
    } catch (error) {
      console.error("Failed to edit comment:", error);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Delete this comment?")) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setComments(prev => prev.filter(c => c.id !== commentId));
      }
    } catch (error) {
      console.error("Failed to delete comment:", error);
    }
  };

  // Subtask functions
  const fetchSubtasks = async (taskId: string) => {
    try {
      const res = await fetch(Routes.api.taskSubtasks(taskId));
      const data = await res.json();
      if (data.success) {
        setSubtasks(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch subtasks:", error);
    }
  };

  const handleAddSubtask = async () => {
    if (!newSubtaskTitle.trim() || !task) return;

    setIsAddingSubtask(true);
    try {
      const res = await fetch(Routes.api.taskSubtasks(task.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newSubtaskTitle }),
      });
      const data = await res.json();
      if (data.success) {
        setSubtasks(prev => [...prev, data.data]);
        setNewSubtaskTitle("");
        setShowSubtaskForm(false);
      }
    } catch (error) {
      console.error("Failed to add subtask:", error);
    } finally {
      setIsAddingSubtask(false);
    }
  };

  const handleToggleSubtask = async (subtaskId: string, currentStatus: string) => {
    const newStatus = currentStatus === "DONE" ? "TODO" : "DONE";
    try {
      const res = await fetch(Routes.api.task(subtaskId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setSubtasks(prev => prev.map(s => (s.id === subtaskId ? { ...s, status: newStatus } : s)));
      }
    } catch (error) {
      console.error("Failed to toggle subtask:", error);
    }
  };

  // Time formatting helper
  const formatTime = (minutes: number) => {
    if (minutes === 0) return "0m";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  // Parse time input (e.g., "1h 30m", "90m", "1.5h")
  const parseTimeInput = (input: string): number => {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) return 0;

    // Try "Xh Ym" format
    const hm = trimmed.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*m)?$/);
    if (hm) {
      const hours = parseFloat(hm[1]);
      const mins = parseInt(hm[2] || "0");
      return Math.round(hours * 60) + mins;
    }

    // Try "Xm" format
    const m = trimmed.match(/^(\d+)\s*m$/);
    if (m) return parseInt(m[1]);

    // Try plain number (assume minutes)
    const num = parseFloat(trimmed);
    if (!isNaN(num)) return Math.round(num);

    return 0;
  };

  const handleLogTime = async () => {
    const minutes = parseTimeInput(timeToLog);
    if (minutes <= 0 || !task) return;

    const newLoggedTime = loggedTime + minutes;
    try {
      const res = await fetch(Routes.api.task(task.id), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loggedTime: newLoggedTime }),
      });
      const data = await res.json();
      if (data.success) {
        setLoggedTime(newLoggedTime);
        setTimeToLog("");
        setShowLogTimeForm(false);
      }
    } catch (error) {
      console.error("Failed to log time:", error);
    }
  };

  const handleUpdateEstimate = async (newEstimate: number) => {
    if (!task) return;
    try {
      const res = await fetch(Routes.api.task(task.id), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimatedTime: newEstimate }),
      });
      const data = await res.json();
      if (data.success) {
        setEstimatedTime(newEstimate);
      }
    } catch (error) {
      console.error("Failed to update estimate:", error);
    }
  };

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

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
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
                  rows={4}
                  className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Add a description..."
                />
              </div>

              {/* Subtasks Section */}
              {type !== "SUBTASK" && (
                <div>
                  <label className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                    <Check className="h-4 w-4" />
                    Subtasks ({subtasks.length})
                    {subtasks.length > 0 && (
                      <span className="text-xs text-gray-400">
                        {subtasks.filter(s => s.status === "DONE").length}/{subtasks.length} done
                      </span>
                    )}
                  </label>

                  {/* Subtask Progress */}
                  {subtasks.length > 0 && (
                    <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full bg-green-500 transition-all"
                        style={{
                          width: `${(subtasks.filter(s => s.status === "DONE").length / subtasks.length) * 100}%`,
                        }}
                      />
                    </div>
                  )}

                  {/* Subtasks List */}
                  <div className="mb-3 space-y-2">
                    {subtasks.map(subtask => (
                      <div key={subtask.id} className="group flex items-center gap-3 rounded-lg p-2 hover:bg-gray-50">
                        <button
                          onClick={() => handleToggleSubtask(subtask.id, subtask.status)}
                          className={`flex h-5 w-5 items-center justify-center rounded border-2 transition-colors ${
                            subtask.status === "DONE"
                              ? "border-green-500 bg-green-500 text-white"
                              : "border-gray-300 hover:border-green-500"
                          }`}
                        >
                          {subtask.status === "DONE" && <Check className="h-3 w-3" />}
                        </button>
                        <span
                          className={`flex-1 text-sm ${
                            subtask.status === "DONE" ? "text-gray-400 line-through" : "text-gray-900"
                          }`}
                        >
                          {subtask.title}
                        </span>
                        <span className="font-mono text-xs text-gray-400">{subtask.key}</span>
                        {subtask.assignee && (
                          <div
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-[10px] font-medium text-white"
                            title={subtask.assignee.name || subtask.assignee.email}
                          >
                            {(subtask.assignee.name || subtask.assignee.email).charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Add Subtask Form */}
                  {showSubtaskForm ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSubtaskTitle}
                        onChange={e => setNewSubtaskTitle(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") handleAddSubtask();
                          if (e.key === "Escape") {
                            setShowSubtaskForm(false);
                            setNewSubtaskTitle("");
                          }
                        }}
                        placeholder="Subtask title..."
                        className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                      />
                      <button
                        onClick={handleAddSubtask}
                        disabled={isAddingSubtask || !newSubtaskTitle.trim()}
                        className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        Add
                      </button>
                      <button
                        onClick={() => {
                          setShowSubtaskForm(false);
                          setNewSubtaskTitle("");
                        }}
                        className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowSubtaskForm(true)}
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      + Add subtask
                    </button>
                  )}
                </div>
              )}

              {/* Parent Task Link (for subtasks) */}
              {task.parent && (
                <div className="text-sm text-gray-500">
                  Subtask of <span className="font-mono text-gray-700">{task.parent.key}</span> {task.parent.title}
                </div>
              )}

              {/* Comments Section */}
              <div>
                <label className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <MessageSquare className="h-4 w-4" />
                  Comments ({comments.length})
                </label>

                {/* Add Comment */}
                <div className="mb-4 flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={e => setNewComment(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleAddComment()}
                    placeholder="Write a comment..."
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleAddComment}
                    disabled={isAddingComment || !newComment.trim()}
                    className="rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>

                {/* Comments List */}
                <div className="max-h-64 space-y-3 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="py-4 text-center text-sm text-gray-500">No comments yet</p>
                  ) : (
                    comments.map(comment => (
                      <div key={comment.id} className="group flex gap-3">
                        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-medium text-white">
                          {(comment.author.name || comment.author.email).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900">
                              {comment.author.name || comment.author.email}
                            </span>
                            <span className="text-xs text-gray-400">{formatDate(comment.createdAt)}</span>
                            {comment.createdAt !== comment.updatedAt && (
                              <span className="text-xs text-gray-400">(edited)</span>
                            )}

                            {/* Actions */}
                            {currentUserId === comment.author.id && (
                              <div ref={commentMenuRef} className="relative ml-auto opacity-0 group-hover:opacity-100">
                                <button
                                  onClick={() => setCommentMenuId(commentMenuId === comment.id ? null : comment.id)}
                                  className="rounded p-1 text-gray-400 hover:text-gray-600"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                                {commentMenuId === comment.id && (
                                  <div className="absolute right-0 top-full z-10 mt-1 rounded-lg border border-gray-200 bg-white shadow-lg">
                                    <button
                                      onClick={() => {
                                        setEditingCommentId(comment.id);
                                        setEditingContent(comment.content);
                                        setCommentMenuId(null);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                      <Pencil className="h-3 w-3" />
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => {
                                        handleDeleteComment(comment.id);
                                        setCommentMenuId(null);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {editingCommentId === comment.id ? (
                            <div className="mt-1 flex gap-2">
                              <input
                                type="text"
                                value={editingContent}
                                onChange={e => setEditingContent(e.target.value)}
                                onKeyDown={e => {
                                  if (e.key === "Enter") handleEditComment(comment.id);
                                  if (e.key === "Escape") {
                                    setEditingCommentId(null);
                                    setEditingContent("");
                                  }
                                }}
                                className="flex-1 rounded border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                              />
                              <button
                                onClick={() => handleEditComment(comment.id)}
                                className="rounded bg-blue-600 px-2 py-1 text-xs text-white hover:bg-blue-700"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => {
                                  setEditingCommentId(null);
                                  setEditingContent("");
                                }}
                                className="rounded px-2 py-1 text-xs text-gray-600 hover:bg-gray-100"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <p className="mt-1 text-sm text-gray-700">{comment.content}</p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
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

              {/* Time Tracking */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Clock className="h-4 w-4" />
                  Time Tracking
                </label>

                {/* Progress bar */}
                {estimatedTime > 0 && (
                  <div className="mb-3">
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full transition-all ${loggedTime > estimatedTime ? "bg-red-500" : "bg-blue-500"}`}
                        style={{ width: `${Math.min((loggedTime / estimatedTime) * 100, 100)}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-gray-500">
                      <span>{formatTime(loggedTime)} logged</span>
                      <span>{formatTime(estimatedTime)} estimated</span>
                    </div>
                  </div>
                )}

                {/* Time display */}
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-gray-600">Logged:</span>
                  <span className="font-medium text-gray-900">{formatTime(loggedTime)}</span>
                </div>
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span className="text-gray-600">Estimate:</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleUpdateEstimate(Math.max(0, estimatedTime - 30))}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[50px] text-center font-medium text-gray-900">
                      {formatTime(estimatedTime)}
                    </span>
                    <button
                      onClick={() => handleUpdateEstimate(estimatedTime + 30)}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Log time form */}
                {showLogTimeForm ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={timeToLog}
                      onChange={e => setTimeToLog(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === "Enter") handleLogTime();
                        if (e.key === "Escape") {
                          setShowLogTimeForm(false);
                          setTimeToLog("");
                        }
                      }}
                      placeholder="e.g., 1h 30m"
                      className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                    <button
                      onClick={handleLogTime}
                      disabled={!timeToLog.trim()}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Log
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowLogTimeForm(true)}
                    className="w-full rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm text-gray-500 hover:border-gray-400 hover:text-gray-600"
                  >
                    + Log time
                  </button>
                )}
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
