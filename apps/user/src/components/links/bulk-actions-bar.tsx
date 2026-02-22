"use client";

import { useState, useCallback } from "react";
import { Trash2, Archive, FolderInput, Tag, X, Loader2, Download } from "lucide-react";
import { toast } from "sonner";
import { useBulkLinkOperation, useLinkFolders, useLinkTags } from "@/hooks/use-shortlinks";
import type { ILinkListParams } from "@/services/shortlink";

interface BulkActionsBarProps {
  selectedIds: Set<string>;
  onClearSelection: () => void;
  params?: ILinkListParams;
}

type BulkAction = "delete" | "archive" | "unarchive" | "move" | "assignTags";

export function BulkActionsBar({ selectedIds, onClearSelection }: BulkActionsBarProps) {
  const bulkOp = useBulkLinkOperation();
  const { data: foldersData } = useLinkFolders();
  const { data: tagsData } = useLinkTags();
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const [showTagMenu, setShowTagMenu] = useState(false);
  const [confirmAction, setConfirmAction] = useState<BulkAction | null>(null);

  const folders = foldersData?.docs ?? [];
  const tags = tagsData?.docs ?? [];
  const count = selectedIds.size;

  const executeBulk = useCallback(
    (action: BulkAction, extra?: { folderId?: string | null; tagIds?: string[] }) => {
      bulkOp.mutate(
        {
          action: action as Parameters<typeof bulkOp.mutate>[0]["action"],
          linkIds: Array.from(selectedIds),
          ...extra,
        },
        {
          onSuccess: result => {
            toast.success(`${result.successCount} link(s) updated`);
            onClearSelection();
            setConfirmAction(null);
            setShowMoveMenu(false);
            setShowTagMenu(false);
          },
          onError: () => {
            toast.error("Bulk operation failed");
          },
        }
      );
    },
    [selectedIds, bulkOp, onClearSelection]
  );

  const handleAction = useCallback(
    (action: BulkAction) => {
      if (action === "delete" && confirmAction !== "delete") {
        setConfirmAction("delete");
        return;
      }
      executeBulk(action);
    },
    [confirmAction, executeBulk]
  );

  return (
    <div className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2">
      <div className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 shadow-lg">
        <span className="bg-primary flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white">
          {count}
        </span>
        <span className="text-sm font-medium text-gray-700">selected</span>

        <div className="mx-2 h-5 w-px bg-gray-200" />

        <button
          type="button"
          onClick={() => handleAction("archive")}
          disabled={bulkOp.isPending}
          className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
          title="Archive"
        >
          <Archive className="h-4 w-4" />
          Archive
        </button>

        {/* Move to folder */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowMoveMenu(!showMoveMenu);
              setShowTagMenu(false);
            }}
            disabled={bulkOp.isPending}
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
          >
            <FolderInput className="h-4 w-4" />
            Move
          </button>
          {showMoveMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMoveMenu(false)} />
              <div className="absolute bottom-full left-0 z-20 mb-1 w-40 rounded-lg border bg-white py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => executeBulk("move", { folderId: null })}
                  className="w-full px-3 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-50"
                >
                  Unsorted
                </button>
                {folders.map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => executeBulk("move", { folderId: f.id })}
                    className="w-full px-3 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-50"
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Assign tags */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowTagMenu(!showTagMenu);
              setShowMoveMenu(false);
            }}
            disabled={bulkOp.isPending}
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
          >
            <Tag className="h-4 w-4" />
            Tag
          </button>
          {showTagMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowTagMenu(false)} />
              <div className="absolute bottom-full left-0 z-20 mb-1 w-40 rounded-lg border bg-white py-1 shadow-lg">
                {tags.length === 0 ? (
                  <p className="px-3 py-1.5 text-xs text-gray-400">No tags</p>
                ) : (
                  tags.map(tag => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => executeBulk("assignTags", { tagIds: [tag.id] })}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tag.color || "#6b7280" }} />
                      {tag.name}
                    </button>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleAction("delete")}
          disabled={bulkOp.isPending}
          className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-red-600 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
          {confirmAction === "delete" ? "Confirm" : "Delete"}
        </button>

        {bulkOp.isPending && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}

        <div className="mx-1 h-5 w-px bg-gray-200" />

        <button
          type="button"
          onClick={onClearSelection}
          className="text-gray-400 hover:text-gray-600"
          title="Clear selection"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
