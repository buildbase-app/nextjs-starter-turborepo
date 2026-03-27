"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, List, Eye } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { useDialogManager } from "@cms/dialog-manager";
import { CONTACT_DIALOG_KEYS } from "@/dialogs/constants";

interface ContactList {
  id: string;
  name: string;
  description?: string | null;
  createdAt: string;
  _count: { members: number };
}

export function ContactListsTable() {
  const router = useRouter();
  const { openDialog } = useDialogManager();
  const [lists, setLists] = useState<ContactList[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchLists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/contact-lists");
      const json = (await res.json()) as { lists?: ContactList[] };
      setLists(json.lists ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLists();
  }, [fetchLists]);

  const openCreateListDialog = () => {
    openDialog(CONTACT_DIALOG_KEYS.CREATE_CONTACT_LIST, {
      onSave: async (data: { name: string; description: string }) => {
        const res = await fetch("/api/contact-lists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: data.name, description: data.description || undefined }),
        });
        const json = (await res.json()) as { id?: string; error?: string };
        if (!res.ok) throw new Error(json.error ?? "Failed to create list");
      },
      onSuccess: () => void fetchLists(),
    } as never);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete list "${name}" and all its memberships?`)) return;
    setDeletingId(id);
    try {
      await fetch(`/api/contact-lists/${id}`, { method: "DELETE" });
      setLists(prev => prev.filter(l => l.id !== id));
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-24">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 md:p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Contact Lists</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {lists.length} list{lists.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={openCreateListDialog}>
          <Plus className="mr-2 h-4 w-4" /> New list
        </Button>
      </div>

      {lists.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed py-20 text-center">
          <List className="text-muted-foreground/40 mx-auto mb-4 h-10 w-10" />
          <p className="mb-1 font-medium">No contact lists yet</p>
          <p className="text-muted-foreground mb-6 text-sm">
            Create lists to organise contacts and reuse them across campaigns
          </p>
          <Button onClick={openCreateListDialog}>
            <Plus className="mr-2 h-4 w-4" /> Create a list
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b text-left">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 text-right font-medium">Contacts</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {lists.map(l => (
                <tr
                  key={l.id}
                  className="hover:bg-muted/30 cursor-pointer border-b last:border-0"
                  onClick={() => router.push(`/contact-lists/${l.id}`)}
                >
                  <td className="px-4 py-3 font-medium">{l.name}</td>
                  <td className="text-muted-foreground px-4 py-3">{l.description ?? "—"}</td>
                  <td className="px-4 py-3 text-right font-semibold">{l._count.members.toLocaleString()}</td>
                  <td className="text-muted-foreground px-4 py-3">{new Date(l.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/contact-lists/${l.id}`)}
                        title="View"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => void handleDelete(l.id, l.name)}
                        disabled={deletingId === l.id}
                        title="Delete"
                      >
                        {deletingId === l.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
