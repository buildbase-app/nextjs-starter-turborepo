"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Search, Trash2, Loader2, Users, Pencil, X, Check } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Input } from "@cms/ui/components/ui/input";
import { Badge } from "@cms/ui/components/ui/badge";
import { useDialogManager } from "@cms/dialog-manager";
import { CONTACT_DIALOG_KEYS } from "@/dialogs/constants";

interface Contact {
  id: string;
  email: string;
  name?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  _count?: { listMemberships: number };
}

export function ContactsTable() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const router = useRouter();
  const { openDialog } = useDialogManager();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadMsg, setUploadMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [importJob, setImportJob] = useState<{
    jobId: string;
    progress: number;
    total: number;
    uploading?: boolean;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Edit inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      const res = await fetch(`/api/contacts?${params.toString()}`);
      const json = (await res.json()) as {
        contacts?: Contact[];
        pagination?: { total: number; totalPages: number };
      };
      setContacts(json.contacts ?? []);
      setTotal(json.pagination?.total ?? 0);
      setTotalPages(json.pagination?.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void fetchContacts();
  }, [fetchContacts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const openAddContactDialog = () => {
    openDialog(CONTACT_DIALOG_KEYS.ADD_CONTACT, {
      onSave: async (data: { email: string; name: string }) => {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const json = (await res.json()) as { id?: string; error?: string };
        if (!res.ok) throw new Error(json.error ?? "Failed to add contact");
      },
      onSuccess: () => void fetchContacts(),
    } as never);
  };

  const stopPolling = () => {
    if (pollRef.current) {
      clearTimeout(pollRef.current);
      pollRef.current = null;
    }
  };

  const pollJobStatus = (jobId: string) => {
    stopPolling();
    // Exponential backoff: 500 ms → 1 s → 2 s → cap at 3 s.
    // 200 contacts finish in ~150 ms — the first poll at 500 ms catches it
    // immediately rather than waiting a full 2 s fixed interval.
    let delay = 500;
    let networkErrors = 0;
    const MAX_NETWORK_ERRORS = 5; // stop after 5 consecutive failures (~30 s)

    const tick = async () => {
      try {
        const res = await fetch(`/api/contacts/import/status?jobId=${jobId}`);
        const json = (await res.json()) as {
          status: string;
          progress: number;
          added: number;
          updated: number;
          invalid: number;
        };
        networkErrors = 0; // reset on any successful response

        if (json.status === "done") {
          setImportJob(null);
          setUploadMsg({
            ok: true,
            text: `Import complete: ${json.added.toLocaleString()} added, ${json.updated.toLocaleString()} updated${json.invalid ? `, ${json.invalid} invalid` : ""}`,
          });
          void fetchContacts();
          return; // stop polling
        }

        if (json.status === "error") {
          setImportJob(null);
          setUploadMsg({ ok: false, text: "Import failed. Please try uploading again." });
          return; // stop polling
        }

        setImportJob(prev => (prev ? { ...prev, progress: json.progress } : null));
      } catch {
        networkErrors++;
        if (networkErrors >= MAX_NETWORK_ERRORS) {
          setImportJob(null);
          setUploadMsg({ ok: false, text: "Could not reach the server. Refresh the page to check import status." });
          return; // stop polling
        }
      }

      delay = Math.min(delay * 2, 3000);
      pollRef.current = setTimeout(() => void tick(), delay);
    };

    pollRef.current = setTimeout(() => void tick(), delay);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadMsg(null);
    setImportJob(null);

    // Vercel hard limit is ~4.5 MB on incoming request bodies.
    // Files above 3.5 MB use presigned upload (browser → storage directly).
    // Files below go through the regular multipart route.
    const PRESIGN_THRESHOLD_BYTES = 3.5 * 1024 * 1024; // 3.5 MB

    try {
      if (file.size > PRESIGN_THRESHOLD_BYTES) {
        // ── Large file: presigned upload flow ──────────────────────────────
        // Step 1: get a presigned PUT URL from the server
        const presignRes = await fetch("/api/contacts/import/presign");
        const presignJson = (await presignRes.json()) as {
          uploadUrl?: string;
          filePath?: string;
          jobId?: string;
          error?: string;
        };
        if (!presignRes.ok || presignJson.error) {
          // 503 = localhost dev or storage not configured — fall through to direct upload
          // The server will handle it (sync fallback or QStash if a public URL is ever set)
          if (presignRes.status === 503) {
            const form = new FormData();
            form.append("file", file);
            const res = await fetch("/api/contacts/import", { method: "POST", body: form });
            const json = (await res.json()) as {
              jobId?: string;
              totalRows?: number;
              error?: string;
              added?: number;
              updated?: number;
              invalid?: number;
            };
            if (json.error) {
              setUploadMsg({ ok: false, text: json.error });
            } else if (json.jobId) {
              setImportJob({ jobId: json.jobId, progress: 0, total: json.totalRows ?? 0 });
              pollJobStatus(json.jobId);
            } else {
              setUploadMsg({
                ok: true,
                text: `Imported: ${json.added ?? 0} added, ${json.updated ?? 0} updated${json.invalid ? `, ${json.invalid} invalid` : ""}`,
              });
              void fetchContacts();
            }
            if (fileRef.current) fileRef.current.value = "";
            return;
          }
          throw new Error(presignJson.error ?? "Failed to get upload URL");
        }

        const { uploadUrl, filePath, jobId } = presignJson as {
          uploadUrl: string;
          filePath: string;
          jobId: string;
        };

        // Show uploading state before the PUT (can take seconds for large files)
        setImportJob({ jobId, progress: 0, total: 0, uploading: true });

        // Step 2: PUT the file directly to storage — never touches Vercel
        const putRes = await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": "text/csv" },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(`Storage upload failed: ${putRes.status}`);
        }

        // Step 3: parse locally to count valid/invalid rows for progress display
        const text = await file.text();
        const lines = text.split("\n").filter(l => l.trim());
        // Rough count: subtract header, estimate valid rows (server will re-validate)
        const estimatedRows = Math.max(0, lines.length - 1);

        // Step 4: tell the server the upload succeeded → creates Redis job + queues QStash
        const confirmRes = await fetch("/api/contacts/import/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId, filePath, totalRows: estimatedRows, invalidCount: 0 }),
        });
        const confirmJson = (await confirmRes.json()) as {
          jobId?: string;
          totalRows?: number;
          error?: string;
        };
        if (!confirmRes.ok || confirmJson.error) {
          throw new Error(confirmJson.error ?? "Failed to confirm upload");
        }

        setImportJob({ jobId, progress: 0, total: confirmJson.totalRows ?? estimatedRows });
        pollJobStatus(jobId);
      } else {
        // ── Small file: direct multipart upload ────────────────────────────
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/contacts/import", { method: "POST", body: form });
        const json = (await res.json()) as {
          jobId?: string;
          totalRows?: number;
          error?: string;
          // sync fallback fields
          added?: number;
          updated?: number;
          invalid?: number;
        };
        if (json.error) {
          setUploadMsg({ ok: false, text: json.error });
        } else if (json.jobId) {
          setImportJob({ jobId: json.jobId, progress: 0, total: json.totalRows ?? 0 });
          pollJobStatus(json.jobId);
        } else {
          setUploadMsg({
            ok: true,
            text: `Imported: ${json.added ?? 0} added, ${json.updated ?? 0} updated${json.invalid ? `, ${json.invalid} invalid` : ""}`,
          });
          void fetchContacts();
        }
      }
    } catch (err) {
      setUploadMsg({ ok: false, text: err instanceof Error ? err.message : "Upload failed" });
      setImportJob(null);
    }

    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Delete contact "${email}"?`)) return;
    setDeletingId(id);
    try {
      await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      setContacts(prev => prev.filter(c => c.id !== id));
      setTotal(t => t - 1);
    } finally {
      setDeletingId(null);
    }
  };

  const handleEditSave = async (id: string) => {
    await fetch(`/api/contacts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName }),
    });
    setContacts(prev => prev.map(c => (c.id === id ? { ...c, name: editName } : c)));
    setEditingId(null);
  };

  return (
    <div className="space-y-6 p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Contacts</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {total.toLocaleString()} contact{total !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.txt"
              className="sr-only"
              onChange={e => void handleImport(e)}
            />
            <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" /> Import CSV
            </Button>
          </label>
          <Button onClick={openAddContactDialog}>
            <Plus className="mr-2 h-4 w-4" /> Add contact
          </Button>
        </div>
      </div>

      {importJob && (
        <div className="bg-muted/50 rounded-lg border px-4 py-3 text-sm">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-foreground font-medium">
              {importJob.uploading ? "Uploading file…" : `Importing ${importJob.total.toLocaleString()} contacts…`}
            </span>
            {!importJob.uploading && <span className="text-muted-foreground">{importJob.progress}%</span>}
          </div>
          <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
            <div
              className={`h-full rounded-full transition-all duration-500 ${importJob.uploading ? "bg-primary/50 w-full animate-pulse" : "bg-primary"}`}
              style={importJob.uploading ? undefined : { width: `${importJob.progress}%` }}
            />
          </div>
          <p className="text-muted-foreground mt-1.5 text-xs">
            {importJob.uploading
              ? "Sending file to storage — this may take a moment for large files."
              : "Running in the background — you can keep using the app."}
          </p>
        </div>
      )}

      {uploadMsg && (
        <div
          className={`rounded-lg px-4 py-2 text-sm ${uploadMsg.ok ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300" : "bg-destructive/10 text-destructive"}`}
        >
          {uploadMsg.text}
        </div>
      )}

      {/* Search */}
      <form onSubmit={handleSearch} className="flex max-w-sm gap-2">
        <Input
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          placeholder="Search by email or name…"
        />
        <Button type="submit" variant="outline" size="icon">
          <Search className="h-4 w-4" />
        </Button>
        {search && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setSearch("");
              setSearchInput("");
              setPage(1);
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </form>

      {/* Table */}
      {loading ? (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-16">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading…
        </div>
      ) : contacts.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed py-20 text-center">
          <Users className="text-muted-foreground/40 mx-auto mb-4 h-10 w-10" />
          <p className="mb-1 font-medium">{search ? "No contacts found" : "No contacts yet"}</p>
          <p className="text-muted-foreground text-sm">
            {search ? "Try a different search term" : "Add contacts manually or import a CSV file"}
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
                  <th className="px-4 py-3 font-medium">Lists</th>
                  <th className="px-4 py-3 font-medium">Added</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {contacts.map(c => (
                  <tr key={c.id} className="hover:bg-muted/30 border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{c.email}</td>
                    <td className="px-4 py-3">
                      {editingId === c.id ? (
                        <div className="flex items-center gap-1">
                          <Input
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            className="h-7 w-36 text-xs"
                          />
                          <button
                            onClick={() => void handleEditSave(c.id)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground group flex items-center gap-1">
                          {c.name || "—"}
                          <button
                            onClick={() => {
                              setEditingId(c.id);
                              setEditName(c.name ?? "");
                            }}
                            className="opacity-0 transition-opacity group-hover:opacity-100"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="text-xs">
                        {c._count?.listMemberships ?? 0} list{(c._count?.listMemberships ?? 0) !== 1 ? "s" : ""}
                      </Badge>
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => void handleDelete(c.id, c.email)}
                        disabled={deletingId === c.id}
                        className="text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40"
                      >
                        {deletingId === c.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* CSV hint */}
      <p className="text-muted-foreground text-xs">
        CSV must have an <strong>email</strong> column. Optional: <strong>name</strong> and custom columns (e.g.{" "}
        <code>company</code>) used as <code>{"{{company}}"}</code> in templates.
      </p>
    </div>
  );
}
