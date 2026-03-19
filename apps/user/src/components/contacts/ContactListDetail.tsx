"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2, UserPlus, Upload, Search, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Input } from "@cms/ui/components/ui/input";

interface Contact {
  id: string;
  email: string;
  name?: string | null;
  createdAt: string;
}

interface ContactList {
  id: string;
  name: string;
  description?: string | null;
  _count: { members: number };
}

interface SearchResult {
  id: string;
  email: string;
  name?: string | null;
}

export function ContactListDetail({ listId }: { listId: string }) {
  const router = useRouter();
  const [list, setList] = useState<ContactList | null>(null);
  const [members, setMembers] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Add contacts search
  const [searchInput, setSearchInput] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingIds, setAddingIds] = useState<Set<string>>(new Set());

  // CSV import to list
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/contact-lists/${listId}/members?page=${page}&limit=20`);
      const json = (await res.json()) as {
        list?: ContactList;
        members?: Contact[];
        pagination?: { total: number; totalPages: number };
      };
      if (json.list) setList(json.list);
      setMembers(json.members ?? []);
      setTotal(json.pagination?.total ?? 0);
      setTotalPages(json.pagination?.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  }, [listId, page]);

  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  const handleSearch = async (q: string) => {
    setSearchInput(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const params = new URLSearchParams({ search: q, limit: "10", excludeListId: listId });
      const res = await fetch(`/api/contacts?${params.toString()}`);
      const json = (await res.json()) as { contacts?: SearchResult[] };
      setSearchResults(json.contacts ?? []);
    } finally {
      setSearching(false);
    }
  };

  const handleAddContact = async (contactId: string) => {
    setAddingIds(prev => new Set(prev).add(contactId));
    try {
      await fetch(`/api/contact-lists/${listId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactIds: [contactId] }),
      });
      // Re-run search to remove the just-added contact from results
      const q = searchInput;
      setSearchResults([]);
      void fetchMembers();
      if (q.trim()) void handleSearch(q);
    } finally {
      setAddingIds(prev => {
        const n = new Set(prev);
        n.delete(contactId);
        return n;
      });
    }
  };

  const handleRemove = async (contactId: string) => {
    setRemovingId(contactId);
    try {
      await fetch(`/api/contact-lists/${listId}/members/${contactId}`, { method: "DELETE" });
      setMembers(prev => prev.filter(m => m.id !== contactId));
      setTotal(t => t - 1);
    } finally {
      setRemovingId(null);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMsg(null);

    // Import contacts first, then add them to this list
    const form = new FormData();
    form.append("file", file);
    try {
      const importRes = await fetch("/api/contacts/import", { method: "POST", body: form });
      const importJson = (await importRes.json()) as { added?: number; updated?: number; error?: string };
      if (importJson.error) {
        setImportMsg({ ok: false, text: importJson.error });
        return;
      }

      // Now add newly imported contacts to this list via a fresh search matching new emails
      // For simplicity: re-fetch all contacts for this workspace and add those not already in list
      const contactsRes = await fetch(`/api/contacts?limit=100`);
      const contactsJson = (await contactsRes.json()) as { contacts?: { id: string }[] };
      const ids = (contactsJson.contacts ?? []).map(c => c.id);
      if (ids.length > 0) {
        await fetch(`/api/contact-lists/${listId}/members`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contactIds: ids }),
        });
      }

      setImportMsg({
        ok: true,
        text: `Imported ${importJson.added ?? 0} new, ${importJson.updated ?? 0} updated — added to list`,
      });
      void fetchMembers();
    } catch {
      setImportMsg({ ok: false, text: "Import failed" });
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  if (loading && !list) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-24">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading…
      </div>
    );
  }

  if (!list) {
    return <div className="text-muted-foreground py-24 text-center">List not found.</div>;
  }

  return (
    <div className="space-y-6 p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            onClick={() => router.push("/contact-lists")}
            className="text-muted-foreground hover:text-foreground mb-2 flex items-center gap-1 text-sm"
          >
            <ChevronLeft className="h-4 w-4" /> All lists
          </button>
          <h1 className="text-2xl font-bold">{list.name}</h1>
          {list.description && <p className="text-muted-foreground mt-1 text-sm">{list.description}</p>}
          <p className="text-muted-foreground mt-1 text-sm">
            {total.toLocaleString()} member{total !== 1 ? "s" : ""}
          </p>
        </div>
        <label>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.txt"
            className="sr-only"
            onChange={e => void handleImport(e)}
          />
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="mr-2 h-4 w-4" /> Import & add CSV
          </Button>
        </label>
      </div>

      {importMsg && (
        <div
          className={`rounded-lg px-4 py-2 text-sm ${importMsg.ok ? "bg-green-50 text-green-700" : "bg-destructive/10 text-destructive"}`}
        >
          {importMsg.text}
        </div>
      )}

      {/* Add existing contact search */}
      <div className="space-y-3 rounded-lg border p-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <UserPlus className="h-4 w-4" /> Add existing contacts
        </p>
        <div className="relative max-w-sm">
          <Search className="text-muted-foreground absolute left-3 top-2.5 h-4 w-4" />
          <Input
            value={searchInput}
            onChange={e => void handleSearch(e.target.value)}
            placeholder="Search by email or name…"
            className="pl-9"
          />
          {searching && <Loader2 className="text-muted-foreground absolute right-3 top-2.5 h-4 w-4 animate-spin" />}
        </div>
        {searchResults.length > 0 && (
          <div className="max-h-48 divide-y overflow-auto rounded-lg border">
            {searchResults.map(c => (
              <div key={c.id} className="hover:bg-muted/30 flex items-center justify-between px-3 py-2">
                <div>
                  <p className="text-sm font-medium">{c.email}</p>
                  {c.name && <p className="text-muted-foreground text-xs">{c.name}</p>}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleAddContact(c.id)}
                  disabled={addingIds.has(c.id)}
                >
                  {addingIds.has(c.id) ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Add"}
                </Button>
              </div>
            ))}
          </div>
        )}
        {searchInput && !searching && searchResults.length === 0 && (
          <p className="text-muted-foreground text-xs">No contacts found. Import a CSV to add new ones.</p>
        )}
      </div>

      {/* Members table */}
      {loading ? (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-8">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading members…
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed py-12 text-center">
          <p className="text-muted-foreground text-sm">
            No members yet. Search for existing contacts or import a CSV above.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b text-left">
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Added</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {members.map(m => (
                  <tr key={m.id} className="hover:bg-muted/30 border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{m.email}</td>
                    <td className="text-muted-foreground px-4 py-3">{m.name ?? "—"}</td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => void handleRemove(m.id)}
                        disabled={removingId === m.id}
                        className="text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40"
                        title="Remove from list"
                      >
                        {removingId === m.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <X className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
