"use client";

import { useState, useEffect } from "react";
import { Clock, Plus, Minus, Pencil, Trash2, X, Check, Calendar } from "lucide-react";
import { Routes } from "@/data/routes";

export interface TimeEntry {
  id: string;
  minutes: number;
  description: string | null;
  date: string;
  createdAt: string;
  user: { id: string; name: string | null; email: string; image: string | null };
}

interface TimeTrackerProps {
  taskId: string;
  estimatedTime: number;
  loggedTime: number;
  onEstimatedTimeChange?: (minutes: number) => void;
  onLoggedTimeChange?: (minutes: number) => void;
  currentUserId?: string;
}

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
  if (hm && hm[1]) {
    const hours = parseFloat(hm[1]);
    const mins = parseInt(hm[2] ?? "0");
    return Math.round(hours * 60) + mins;
  }

  // Try "Xm" format
  const m = trimmed.match(/^(\d+)\s*m$/);
  if (m && m[1]) return parseInt(m[1]);

  // Try plain number (assume minutes)
  const num = parseFloat(trimmed);
  if (!isNaN(num)) return Math.round(num);

  return 0;
};

// Format date for display
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export function TimeTracker({
  taskId,
  estimatedTime,
  loggedTime,
  onEstimatedTimeChange,
  onLoggedTimeChange,
  currentUserId,
}: TimeTrackerProps) {
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLogForm, setShowLogForm] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  // Form state for new entry
  const [newDuration, setNewDuration] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0] ?? "");

  // Form state for editing
  const [editDuration, setEditDuration] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDate, setEditDate] = useState("");

  // Fetch time entries on mount
  useEffect(() => {
    fetchTimeEntries();
  }, [taskId]);

  const fetchTimeEntries = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(Routes.api.taskTimeEntries(taskId));
      const data = await res.json();
      if (data.success) {
        setTimeEntries(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch time entries:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogTime = async () => {
    const minutes = parseTimeInput(newDuration);
    if (minutes <= 0) return;

    try {
      const res = await fetch(Routes.api.taskTimeEntries(taskId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minutes,
          description: newDescription.trim() || null,
          date: newDate,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTimeEntries(prev => [data.data, ...prev]);
        onLoggedTimeChange?.(loggedTime + minutes);
        setNewDuration("");
        setNewDescription("");
        setNewDate(new Date().toISOString().split("T")[0] ?? "");
        setShowLogForm(false);
      }
    } catch (error) {
      console.error("Failed to log time:", error);
    }
  };

  const handleUpdateEntry = async (entryId: string) => {
    const minutes = parseTimeInput(editDuration);
    if (minutes <= 0) return;

    const entry = timeEntries.find(e => e.id === entryId);
    if (!entry) return;

    try {
      const res = await fetch(Routes.api.timeEntry(entryId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minutes,
          description: editDescription.trim() || null,
          date: editDate,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTimeEntries(prev => prev.map(e => (e.id === entryId ? data.data : e)));
        const minutesDiff = minutes - entry.minutes;
        onLoggedTimeChange?.(loggedTime + minutesDiff);
        setEditingEntryId(null);
      }
    } catch (error) {
      console.error("Failed to update time entry:", error);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    const entry = timeEntries.find(e => e.id === entryId);
    if (!entry) return;

    if (!confirm("Delete this time entry?")) return;

    try {
      const res = await fetch(Routes.api.timeEntry(entryId), { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setTimeEntries(prev => prev.filter(e => e.id !== entryId));
        onLoggedTimeChange?.(loggedTime - entry.minutes);
      }
    } catch (error) {
      console.error("Failed to delete time entry:", error);
    }
  };

  const handleUpdateEstimate = async (newEstimate: number) => {
    onEstimatedTimeChange?.(newEstimate);
  };

  const startEditing = (entry: TimeEntry) => {
    setEditingEntryId(entry.id);
    setEditDuration(formatTime(entry.minutes));
    setEditDescription(entry.description || "");
    setEditDate(new Date(entry.date).toISOString().split("T")[0] ?? "");
  };

  return (
    <div className="space-y-3">
      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
        <Clock className="h-4 w-4" />
        Time Tracking
      </label>

      {/* Progress bar */}
      {estimatedTime > 0 && (
        <div>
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

      {/* Time summary */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Logged:</span>
          <span className="font-medium text-gray-900">{formatTime(loggedTime)}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Estimate:</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleUpdateEstimate(Math.max(0, estimatedTime - 30))}
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="min-w-[50px] text-center font-medium text-gray-900">{formatTime(estimatedTime)}</span>
            <button
              onClick={() => handleUpdateEstimate(estimatedTime + 30)}
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Log time form */}
      {showLogForm ? (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <div>
            <label className="mb-1 block text-xs text-gray-600">Duration</label>
            <input
              type="text"
              value={newDuration}
              onChange={e => setNewDuration(e.target.value)}
              placeholder="e.g., 1h 30m"
              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-600">Description (optional)</label>
            <input
              type="text"
              value={newDescription}
              onChange={e => setNewDescription(e.target.value)}
              placeholder="What did you work on?"
              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-600">Date</label>
            <input
              type="date"
              value={newDate}
              onChange={e => setNewDate(e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleLogTime}
              disabled={!newDuration.trim()}
              className="flex-1 rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Log Time
            </button>
            <button
              onClick={() => {
                setShowLogForm(false);
                setNewDuration("");
                setNewDescription("");
              }}
              className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowLogForm(true)}
          className="w-full rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm text-gray-500 hover:border-gray-400 hover:text-gray-600"
        >
          + Log time
        </button>
      )}

      {/* Time entries list */}
      {timeEntries.length > 0 && (
        <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
          <div className="text-xs font-medium text-gray-500">Recent entries</div>
          {isLoading ? (
            <div className="py-2 text-center text-sm text-gray-500">Loading...</div>
          ) : (
            timeEntries.map(entry => (
              <div key={entry.id} className="group rounded-lg border border-gray-100 bg-white p-2 text-sm">
                {editingEntryId === entry.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editDuration}
                      onChange={e => setEditDuration(e.target.value)}
                      className="w-full rounded border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Duration"
                    />
                    <input
                      type="text"
                      value={editDescription}
                      onChange={e => setEditDescription(e.target.value)}
                      className="w-full rounded border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Description"
                    />
                    <input
                      type="date"
                      value={editDate}
                      onChange={e => setEditDate(e.target.value)}
                      className="w-full rounded border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleUpdateEntry(entry.id)}
                        className="rounded bg-blue-600 p-1 text-white hover:bg-blue-700"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => setEditingEntryId(null)}
                        className="rounded p-1 text-gray-600 hover:bg-gray-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{formatTime(entry.minutes)}</span>
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <Calendar className="h-3 w-3" />
                          {formatDate(entry.date)}
                        </span>
                      </div>
                      {entry.description && (
                        <p className="mt-0.5 truncate text-xs text-gray-600">{entry.description}</p>
                      )}
                      <p className="mt-0.5 text-xs text-gray-400">{entry.user.name || entry.user.email}</p>
                    </div>
                    {currentUserId === entry.user.id && (
                      <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          onClick={() => startEditing(entry)}
                          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
