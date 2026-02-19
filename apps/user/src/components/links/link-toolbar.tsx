"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, ArrowUpDown, Filter } from "lucide-react";
import { useDomains } from "@/hooks/use-domains";
import { useLinkTags } from "@/hooks/use-shortlinks";
import type { ILinkListParams } from "@/services/shortlink";

interface LinkToolbarProps {
  params: ILinkListParams;
  onChange: (params: ILinkListParams) => void;
  onManageTags?: () => void;
}

const SORT_OPTIONS = [
  { label: "Newest first", sortBy: "createdAt", sortOrder: "desc" },
  { label: "Oldest first", sortBy: "createdAt", sortOrder: "asc" },
  { label: "Most clicks", sortBy: "clicks", sortOrder: "desc" },
  { label: "Least clicks", sortBy: "clicks", sortOrder: "asc" },
] as const;

export function LinkToolbar({ params, onChange, onManageTags }: LinkToolbarProps) {
  const [searchValue, setSearchValue] = useState(params.search ?? "");
  const [showFilters, setShowFilters] = useState(false);
  const [showSort, setShowSort] = useState(false);

  const { data: domainsData } = useDomains();
  const { data: tagsData } = useLinkTags();

  const domains = domainsData ?? [];
  const tags = tagsData?.docs ?? [];

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue !== (params.search ?? "")) {
        onChange({ ...params, search: searchValue || undefined, $page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  const handleDomainChange = useCallback(
    (domain: string) => {
      onChange({ ...params, domain: domain || undefined, $page: 1 });
    },
    [params, onChange]
  );

  const handleTagToggle = useCallback(
    (tagId: string) => {
      const current = params.tagIds ?? [];
      const updated = current.includes(tagId) ? current.filter(id => id !== tagId) : [...current, tagId];
      onChange({ ...params, tagIds: updated.length > 0 ? updated : undefined, $page: 1 });
    },
    [params, onChange]
  );

  const handleArchiveToggle = useCallback(() => {
    onChange({
      ...params,
      archived: params.archived === true ? undefined : true,
      $page: 1,
    });
  }, [params, onChange]);

  const handleSortChange = useCallback(
    (sortBy: string, sortOrder: string) => {
      onChange({ ...params, sortBy, sortOrder, $page: 1 });
      setShowSort(false);
    },
    [params, onChange]
  );

  const handleClearFilters = useCallback(() => {
    onChange({
      $page: 1,
      $limit: params.$limit,
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    setSearchValue("");
  }, [params.$limit, onChange]);

  const hasActiveFilters = !!(params.search || params.domain || params.tagIds?.length || params.archived);
  const currentSort = SORT_OPTIONS.find(
    o => o.sortBy === (params.sortBy ?? "createdAt") && o.sortOrder === (params.sortOrder ?? "desc")
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search links..."
            value={searchValue}
            onChange={e => setSearchValue(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm placeholder:text-gray-400 focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
          />
        </div>

        {/* Filter toggle */}
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors ${
            hasActiveFilters
              ? "border-primary bg-primary/5 text-primary"
              : "border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          <Filter className="h-4 w-4" />
          Filters
          {hasActiveFilters && (
            <span className="bg-primary flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white">
              {[params.domain, params.tagIds?.length, params.archived].filter(Boolean).length}
            </span>
          )}
        </button>

        {/* Sort dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowSort(!showSort)}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-sm text-gray-600 hover:bg-gray-50"
          >
            <ArrowUpDown className="h-4 w-4" />
            {currentSort?.label ?? "Sort"}
          </button>
          {showSort && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowSort(false)} />
              <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded-lg border bg-white py-1 shadow-lg">
                {SORT_OPTIONS.map(option => (
                  <button
                    key={`${option.sortBy}-${option.sortOrder}`}
                    type="button"
                    onClick={() => handleSortChange(option.sortBy, option.sortOrder)}
                    className={`flex w-full items-center px-3 py-2 text-sm ${
                      currentSort === option ? "bg-gray-50 font-medium text-gray-900" : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Expanded filters */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-100 bg-gray-50/50 p-3">
          {/* Domain filter */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Domain</label>
            <select
              value={params.domain ?? ""}
              onChange={e => handleDomainChange(e.target.value)}
              className="h-8 rounded-md border border-gray-200 bg-white px-2 text-sm"
            >
              <option value="">All domains</option>
              {(Array.isArray(domains) ? domains : []).map((d: { id: string; slug: string }) => (
                <option key={d.id} value={d.slug}>
                  {d.slug}
                </option>
              ))}
            </select>
          </div>

          {/* Tags filter */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Tags</label>
            <div className="flex flex-wrap gap-1">
              {tags.map(tag => {
                const isActive = params.tagIds?.includes(tag.id) ?? false;
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleTagToggle(tag.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition-colors ${
                      isActive ? "ring-primary/30 ring-2" : "opacity-60 hover:opacity-100"
                    }`}
                    style={{
                      backgroundColor: tag.color ? `${tag.color}20` : "#e5e7eb",
                      color: tag.color || "#6b7280",
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tag.color || "#6b7280" }} />
                    {tag.name}
                  </button>
                );
              })}
              {tags.length === 0 && <span className="text-xs text-gray-400">No tags yet</span>}
              {onManageTags && (
                <button type="button" onClick={onManageTags} className="text-primary text-xs hover:underline">
                  Manage tags
                </button>
              )}
            </div>
          </div>

          {/* Archive toggle */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Status</label>
            <button
              type="button"
              onClick={handleArchiveToggle}
              className={`h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
                params.archived
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {params.archived ? "Showing Archived" : "Show Archived"}
            </button>
          </div>

          {/* Clear filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="ml-auto text-xs text-gray-500 hover:text-gray-700"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
