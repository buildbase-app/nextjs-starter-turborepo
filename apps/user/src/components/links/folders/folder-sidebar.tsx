"use client";

import { useState, useCallback } from "react";
import { FolderOpen, FolderPlus, Inbox, MoreHorizontal, Pencil, Trash2, Loader2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useLinkFolders, useCreateLinkFolder, useUpdateLinkFolder, useDeleteLinkFolder } from "@/hooks/use-shortlinks";

interface FolderSidebarProps {
  activeFolderId: string | null | undefined;
  onFolderChange: (folderId: string | null | undefined) => void;
}

export function FolderSidebar({ activeFolderId, onFolderChange }: FolderSidebarProps) {
  const { data: foldersData, isLoading } = useLinkFolders();
  const createFolder = useCreateLinkFolder();
  const updateFolder = useUpdateLinkFolder();
  const deleteFolder = useDeleteLinkFolder();

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const folders = foldersData?.docs ?? [];

  const handleCreate = useCallback(() => {
    const name = newName.trim();
    if (!name) return;

    createFolder.mutate(
      { name },
      {
        onSuccess: () => {
          setNewName("");
          setShowCreate(false);
          toast.success("Folder created");
        },
        onError: () => toast.error("Failed to create folder"),
      }
    );
  }, [newName, createFolder]);

  const handleRename = useCallback(() => {
    if (!editingId || !editName.trim()) return;

    updateFolder.mutate(
      { id: editingId, name: editName.trim() },
      {
        onSuccess: () => {
          setEditingId(null);
          toast.success("Folder renamed");
        },
        onError: () => toast.error("Failed to rename folder"),
      }
    );
  }, [editingId, editName, updateFolder]);

  const handleDelete = useCallback(
    (id: string) => {
      if (deleteConfirmId !== id) {
        setDeleteConfirmId(id);
        return;
      }
      deleteFolder.mutate(id, {
        onSuccess: () => {
          setDeleteConfirmId(null);
          setMenuId(null);
          if (activeFolderId === id) {
            onFolderChange(undefined);
          }
          toast.success("Folder deleted");
        },
        onError: () => toast.error("Failed to delete folder"),
      });
    },
    [deleteConfirmId, deleteFolder, activeFolderId, onFolderChange]
  );

  const isActive = (folderId: string | null | undefined) => activeFolderId === folderId;

  return (
    <div className="w-56 shrink-0 border-r border-gray-100 pr-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Folders</h3>
        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          className="text-gray-400 hover:text-gray-600"
          title="New folder"
        >
          <FolderPlus className="h-4 w-4" />
        </button>
      </div>

      {/* Create folder inline */}
      {showCreate && (
        <div className="mb-2 flex gap-1">
          <input
            type="text"
            placeholder="Folder name"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") handleCreate();
              if (e.key === "Escape") setShowCreate(false);
            }}
            className="h-7 flex-1 rounded border border-gray-200 px-2 text-xs focus:border-gray-300 focus:outline-none"
            autoFocus
          />
          <button
            type="button"
            onClick={handleCreate}
            disabled={!newName.trim() || createFolder.isPending}
            className="text-green-600 disabled:opacity-50"
          >
            {createFolder.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      )}

      {/* Folder list */}
      <div className="space-y-0.5">
        {/* All Links */}
        <button
          type="button"
          onClick={() => onFolderChange(undefined)}
          className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
            isActive(undefined) ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:bg-gray-50"
          }`}
        >
          <FolderOpen className="h-4 w-4" />
          All Links
        </button>

        {/* Unsorted */}
        <button
          type="button"
          onClick={() => onFolderChange(null)}
          className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
            isActive(null) ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:bg-gray-50"
          }`}
        >
          <Inbox className="h-4 w-4" />
          Unsorted
        </button>

        {/* Loading */}
        {isLoading && (
          <div className="space-y-1 pt-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-7 animate-pulse rounded bg-gray-100" />
            ))}
          </div>
        )}

        {/* Folders */}
        {folders.map(folder => (
          <div key={folder.id} className="group relative">
            {editingId === folder.id ? (
              <div className="flex items-center gap-1 px-2 py-1">
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") handleRename();
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="h-6 flex-1 rounded border border-gray-200 px-1 text-xs"
                  autoFocus
                />
                <button type="button" onClick={handleRename} className="text-green-600">
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => setEditingId(null)} className="text-gray-400">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onFolderChange(folder.id)}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                  isActive(folder.id) ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <FolderOpen className="h-4 w-4" />
                <span className="flex-1 truncate text-left">{folder.name}</span>
                {folder._count?.links !== undefined && (
                  <span className="text-xs text-gray-400">{folder._count.links}</span>
                )}
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    setMenuId(menuId === folder.id ? null : folder.id);
                    setDeleteConfirmId(null);
                  }}
                  className="hidden text-gray-400 hover:text-gray-600 group-hover:block"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              </button>
            )}

            {/* Context menu */}
            {menuId === folder.id && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />
                <div className="absolute left-full top-0 z-20 ml-1 w-32 rounded-lg border bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(folder.id);
                      setEditName(folder.name);
                      setMenuId(null);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(folder.id)}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deleteConfirmId === folder.id ? "Confirm" : "Delete"}
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
