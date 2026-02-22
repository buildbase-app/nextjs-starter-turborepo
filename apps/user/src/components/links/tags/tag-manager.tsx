"use client";

import { useState, useCallback } from "react";
import { X, Plus, Pencil, Trash2, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { useLinkTags, useCreateLinkTag, useUpdateLinkTag, useDeleteLinkTag } from "@/hooks/use-shortlinks";

interface TagManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

const TAG_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#6b7280",
  "#0ea5e9",
];

export function TagManager({ isOpen, onClose }: TagManagerProps) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(TAG_COLORS[0]!);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: tagsData, isLoading } = useLinkTags();
  const createTag = useCreateLinkTag();
  const updateTag = useUpdateLinkTag();
  const deleteTag = useDeleteLinkTag();

  const tags = tagsData?.docs ?? [];

  const handleCreate = useCallback(() => {
    const name = newName.trim();
    if (!name) return;

    createTag.mutate(
      { name, color: newColor },
      {
        onSuccess: () => {
          setNewName("");
          setNewColor(TAG_COLORS[0]!);
          toast.success("Tag created");
        },
        onError: () => toast.error("Failed to create tag"),
      }
    );
  }, [newName, newColor, createTag]);

  const handleStartEdit = useCallback((id: string, name: string, color: string | null | undefined) => {
    setEditingId(id);
    setEditName(name);
    setEditColor(color || TAG_COLORS[0]!);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (!editingId || !editName.trim()) return;

    updateTag.mutate(
      { id: editingId, name: editName.trim(), color: editColor },
      {
        onSuccess: () => {
          setEditingId(null);
          toast.success("Tag updated");
        },
        onError: () => toast.error("Failed to update tag"),
      }
    );
  }, [editingId, editName, editColor, updateTag]);

  const handleDelete = useCallback(
    (id: string) => {
      if (deleteConfirmId !== id) {
        setDeleteConfirmId(id);
        return;
      }
      deleteTag.mutate(id, {
        onSuccess: () => {
          setDeleteConfirmId(null);
          toast.success("Tag deleted");
        },
        onError: () => toast.error("Failed to delete tag"),
      });
    },
    [deleteConfirmId, deleteTag]
  );

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      <div className="fixed right-0 top-0 z-50 flex h-full w-80 flex-col border-l bg-white shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="text-lg font-semibold">Manage Tags</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Create new tag */}
        <div className="border-b p-4">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Tag name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") handleCreate();
              }}
              className="h-8 flex-1 rounded-md border border-gray-200 px-2 text-sm focus:border-gray-300 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={!newName.trim() || createTag.isPending}
              className="bg-primary text-primary-foreground flex h-8 items-center gap-1 rounded-md px-2 text-sm disabled:opacity-50"
            >
              {createTag.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
              Add
            </button>
          </div>
          <div className="mt-2 flex gap-1">
            {TAG_COLORS.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => setNewColor(color)}
                className={`h-5 w-5 rounded-full transition-transform ${
                  newColor === color ? "scale-125 ring-2 ring-gray-400 ring-offset-1" : "hover:scale-110"
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        {/* Tags list */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-8 animate-pulse rounded bg-gray-100" />
              ))}
            </div>
          ) : tags.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">No tags yet</p>
          ) : (
            <div className="space-y-1">
              {tags.map(tag => (
                <div key={tag.id} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-50">
                  {editingId === tag.id ? (
                    <>
                      <input
                        type="text"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") handleSaveEdit();
                        }}
                        className="h-7 flex-1 rounded border border-gray-200 px-2 text-sm"
                        autoFocus
                      />
                      <div className="flex gap-0.5">
                        {TAG_COLORS.slice(0, 5).map(color => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setEditColor(color)}
                            className={`h-4 w-4 rounded-full ${editColor === color ? "ring-2 ring-gray-400 ring-offset-1" : ""}`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        disabled={updateTag.isPending}
                        className="text-green-600 hover:text-green-700"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: tag.color || "#6b7280" }}
                      />
                      <span className="flex-1 truncate text-sm text-gray-700">{tag.name}</span>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(tag.id, tag.name, tag.color)}
                        className="hidden text-gray-400 hover:text-gray-600 group-hover:block"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tag.id)}
                        className="hidden text-gray-400 hover:text-red-600 group-hover:block"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      {deleteConfirmId === tag.id && <span className="text-xs text-red-500">Click again</span>}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
