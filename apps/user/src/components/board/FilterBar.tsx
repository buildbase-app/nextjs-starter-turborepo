"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Search, User, Tag, Flag, Calendar, X, ChevronDown, Check, Filter } from "lucide-react";
import type { Member, Label } from "./types";

export interface FilterState {
  q: string;
  assigneeIds: string[];
  labelIds: string[];
  priorities: string[];
  dueAfter: string;
  dueBefore: string;
}

export const emptyFilters: FilterState = {
  q: "",
  assigneeIds: [],
  labelIds: [],
  priorities: [],
  dueAfter: "",
  dueBefore: "",
};

interface FilterBarProps {
  members?: Member[];
  labels?: Label[];
  filters: FilterState;
  onChange: (filters: FilterState) => void;
}

const priorityOptions = [
  { value: "LOWEST", label: "Lowest", color: "bg-gray-400" },
  { value: "LOW", label: "Low", color: "bg-green-500" },
  { value: "MEDIUM", label: "Medium", color: "bg-yellow-500" },
  { value: "HIGH", label: "High", color: "bg-orange-500" },
  { value: "HIGHEST", label: "Highest", color: "bg-red-500" },
];

export function FilterBar({ members = [], labels = [], filters, onChange }: FilterBarProps) {
  const [searchInput, setSearchInput] = useState(filters.q);
  const [showAssigneePicker, setShowAssigneePicker] = useState(false);
  const [showLabelPicker, setShowLabelPicker] = useState(false);
  const [showPriorityPicker, setShowPriorityPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const assigneeRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const priorityRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);

  // Sync searchInput when external filters change
  useEffect(() => {
    setSearchInput(filters.q);
  }, [filters.q]);

  // Debounced search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.q) {
        onChange({ ...filters, q: searchInput });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, filters, onChange]);

  // Click outside handlers
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (assigneeRef.current && !assigneeRef.current.contains(e.target as Node)) {
        setShowAssigneePicker(false);
      }
      if (labelRef.current && !labelRef.current.contains(e.target as Node)) {
        setShowLabelPicker(false);
      }
      if (priorityRef.current && !priorityRef.current.contains(e.target as Node)) {
        setShowPriorityPicker(false);
      }
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleAssignee = useCallback(
    (memberId: string) => {
      const newAssignees = filters.assigneeIds.includes(memberId)
        ? filters.assigneeIds.filter(id => id !== memberId)
        : [...filters.assigneeIds, memberId];
      onChange({ ...filters, assigneeIds: newAssignees });
    },
    [filters, onChange]
  );

  const toggleLabel = useCallback(
    (labelId: string) => {
      const newLabels = filters.labelIds.includes(labelId)
        ? filters.labelIds.filter(id => id !== labelId)
        : [...filters.labelIds, labelId];
      onChange({ ...filters, labelIds: newLabels });
    },
    [filters, onChange]
  );

  const togglePriority = useCallback(
    (priority: string) => {
      const newPriorities = filters.priorities.includes(priority)
        ? filters.priorities.filter(p => p !== priority)
        : [...filters.priorities, priority];
      onChange({ ...filters, priorities: newPriorities });
    },
    [filters, onChange]
  );

  const setDateRange = useCallback(
    (dueAfter: string, dueBefore: string) => {
      onChange({ ...filters, dueAfter, dueBefore });
    },
    [filters, onChange]
  );

  const clearAllFilters = useCallback(() => {
    setSearchInput("");
    onChange(emptyFilters);
  }, [onChange]);

  // Count active filters
  const activeFilterCount =
    (filters.q ? 1 : 0) +
    (filters.assigneeIds.length > 0 ? 1 : 0) +
    (filters.labelIds.length > 0 ? 1 : 0) +
    (filters.priorities.length > 0 ? 1 : 0) +
    (filters.dueAfter || filters.dueBefore ? 1 : 0);

  const selectedAssignees = members.filter(m => filters.assigneeIds.includes(m.id));
  const selectedLabels = labels.filter(l => filters.labelIds.includes(l.id));
  const selectedPriorities = priorityOptions.filter(p => filters.priorities.includes(p.value));

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 bg-white px-6 py-3">
      {/* Filter icon with badge */}
      <div className="relative flex items-center gap-2">
        <Filter className="h-4 w-4 text-gray-500" />
        {activeFilterCount > 0 && (
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-medium text-white">
            {activeFilterCount}
          </span>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          placeholder="Search tasks..."
          className="w-48 rounded-lg border border-gray-200 py-2 pl-9 pr-8 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
        {searchInput && (
          <button
            onClick={() => {
              setSearchInput("");
              onChange({ ...filters, q: "" });
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Assignee Dropdown */}
      <div ref={assigneeRef} className="relative">
        <button
          onClick={() => setShowAssigneePicker(!showAssigneePicker)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
            selectedAssignees.length > 0
              ? "border-blue-200 bg-blue-50 text-blue-700"
              : "border-gray-200 text-gray-600 hover:border-gray-300"
          }`}
        >
          <User className="h-4 w-4" />
          <span>
            {selectedAssignees.length > 0
              ? `${selectedAssignees.length} Assignee${selectedAssignees.length > 1 ? "s" : ""}`
              : "Assignee"}
          </span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>

        {showAssigneePicker && (
          <div className="absolute left-0 top-full z-20 mt-1 w-56 rounded-lg border border-gray-200 bg-white shadow-lg">
            <div className="max-h-60 overflow-y-auto py-1">
              {members.length === 0 ? (
                <div className="px-3 py-2 text-sm text-gray-500">No team members</div>
              ) : (
                members.map(member => (
                  <button
                    key={member.id}
                    onClick={() => toggleAssignee(member.id)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-medium text-white">
                        {(member.name || member.email).charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate text-sm text-gray-700">{member.name || member.email}</span>
                    </div>
                    {filters.assigneeIds.includes(member.id) && (
                      <Check className="h-4 w-4 flex-shrink-0 text-blue-600" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Label Dropdown */}
      <div ref={labelRef} className="relative">
        <button
          onClick={() => setShowLabelPicker(!showLabelPicker)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
            selectedLabels.length > 0
              ? "border-blue-200 bg-blue-50 text-blue-700"
              : "border-gray-200 text-gray-600 hover:border-gray-300"
          }`}
        >
          <Tag className="h-4 w-4" />
          <span>
            {selectedLabels.length > 0
              ? `${selectedLabels.length} Label${selectedLabels.length > 1 ? "s" : ""}`
              : "Labels"}
          </span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>

        {showLabelPicker && (
          <div className="absolute left-0 top-full z-20 mt-1 w-56 rounded-lg border border-gray-200 bg-white shadow-lg">
            <div className="max-h-60 overflow-y-auto py-1">
              {labels.length === 0 ? (
                <div className="px-3 py-2 text-sm text-gray-500">No labels</div>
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
                    {filters.labelIds.includes(label.id) && <Check className="h-4 w-4 flex-shrink-0 text-blue-600" />}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Priority Dropdown */}
      <div ref={priorityRef} className="relative">
        <button
          onClick={() => setShowPriorityPicker(!showPriorityPicker)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
            selectedPriorities.length > 0
              ? "border-blue-200 bg-blue-50 text-blue-700"
              : "border-gray-200 text-gray-600 hover:border-gray-300"
          }`}
        >
          <Flag className="h-4 w-4" />
          <span>{selectedPriorities.length > 0 ? `${selectedPriorities.length} Priority` : "Priority"}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>

        {showPriorityPicker && (
          <div className="absolute left-0 top-full z-20 mt-1 w-48 rounded-lg border border-gray-200 bg-white shadow-lg">
            <div className="py-1">
              {priorityOptions.map(priority => (
                <button
                  key={priority.value}
                  onClick={() => togglePriority(priority.value)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 hover:bg-gray-50"
                >
                  <div className="flex items-center gap-2">
                    <div className={`h-2.5 w-2.5 rounded-full ${priority.color}`} />
                    <span className="text-sm text-gray-700">{priority.label}</span>
                  </div>
                  {filters.priorities.includes(priority.value) && (
                    <Check className="h-4 w-4 flex-shrink-0 text-blue-600" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Due Date Range Picker */}
      <div ref={dateRef} className="relative">
        <button
          onClick={() => setShowDatePicker(!showDatePicker)}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
            filters.dueAfter || filters.dueBefore
              ? "border-blue-200 bg-blue-50 text-blue-700"
              : "border-gray-200 text-gray-600 hover:border-gray-300"
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>
            {filters.dueAfter || filters.dueBefore
              ? `${filters.dueAfter || "..."} → ${filters.dueBefore || "..."}`
              : "Due Date"}
          </span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>

        {showDatePicker && (
          <div className="absolute left-0 top-full z-20 mt-1 w-72 rounded-lg border border-gray-200 bg-white p-4 shadow-lg">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">From</label>
                <input
                  type="date"
                  value={filters.dueAfter}
                  onChange={e => setDateRange(e.target.value, filters.dueBefore)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">To</label>
                <input
                  type="date"
                  value={filters.dueBefore}
                  onChange={e => setDateRange(filters.dueAfter, e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              {(filters.dueAfter || filters.dueBefore) && (
                <button
                  onClick={() => setDateRange("", "")}
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                >
                  Clear dates
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clear All Filters */}
      {activeFilterCount > 0 && (
        <button
          onClick={clearAllFilters}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
        >
          <X className="h-4 w-4" />
          Clear all
        </button>
      )}
    </div>
  );
}

// Helper function to create initial filter state
export function createInitialFilterState(): FilterState {
  return { ...emptyFilters };
}

// Helper function to check if any filters are active
export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.q !== "" ||
    filters.assigneeIds.length > 0 ||
    filters.labelIds.length > 0 ||
    filters.priorities.length > 0 ||
    filters.dueAfter !== "" ||
    filters.dueBefore !== ""
  );
}

// Helper function to filter tasks client-side
export function filterTasks<
  T extends {
    title: string;
    description?: string | null;
    assignee?: { id: string } | null;
    labelIds?: string[];
    priority: string;
    dueDate?: string | null;
  },
>(tasks: T[], filters: FilterState): T[] {
  return tasks.filter(task => {
    // Search filter
    if (filters.q) {
      const searchLower = filters.q.toLowerCase();
      const titleMatch = task.title.toLowerCase().includes(searchLower);
      const descMatch = task.description?.toLowerCase().includes(searchLower) ?? false;
      if (!titleMatch && !descMatch) return false;
    }

    // Assignee filter
    if (filters.assigneeIds.length > 0) {
      if (!task.assignee || !filters.assigneeIds.includes(task.assignee.id)) {
        return false;
      }
    }

    // Label filter (OR logic - task matches if it has any of the selected labels)
    if (filters.labelIds.length > 0) {
      const taskLabelIds = task.labelIds ?? [];
      const hasMatchingLabel = filters.labelIds.some(id => taskLabelIds.includes(id));
      if (!hasMatchingLabel) return false;
    }

    // Priority filter
    if (filters.priorities.length > 0) {
      if (!filters.priorities.includes(task.priority)) return false;
    }

    // Due date range filter
    if (filters.dueAfter || filters.dueBefore) {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);

      if (filters.dueAfter) {
        const startDate = new Date(filters.dueAfter);
        if (taskDate < startDate) return false;
      }

      if (filters.dueBefore) {
        const endDate = new Date(filters.dueBefore);
        endDate.setHours(23, 59, 59, 999); // Include entire end day
        if (taskDate > endDate) return false;
      }
    }

    return true;
  });
}
