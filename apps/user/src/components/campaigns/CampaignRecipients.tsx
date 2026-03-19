"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload,
  UserPlus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Mail,
  MousePointerClick,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  List,
} from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@cms/ui/components/ui/select";

interface Recipient {
  id: string;
  email: string;
  name?: string;
  status: string;
  sentAt?: string;
  openedAt?: string;
  clickedAt?: string;
}

interface Props {
  campaignId: string;
  campaignStatus: string;
  totalRecipients: number;
  onRecipientsChanged: () => void;
}

const RECIPIENT_STATUS_COLORS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  PENDING: "outline",
  SENT: "secondary",
  FAILED: "destructive",
  BOUNCED: "destructive",
};

type FilterTab = "ALL" | "SENT" | "FAILED" | "OPENED" | "CLICKED" | "PENDING";

const TABS: { key: FilterTab; label: string; icon: React.ReactNode }[] = [
  { key: "ALL", label: "All", icon: null },
  { key: "SENT", label: "Sent", icon: <CheckCircle2 className="h-3 w-3" /> },
  { key: "OPENED", label: "Opened", icon: <Mail className="h-3 w-3" /> },
  { key: "CLICKED", label: "Clicked", icon: <MousePointerClick className="h-3 w-3" /> },
  { key: "FAILED", label: "Failed", icon: <XCircle className="h-3 w-3" /> },
  { key: "PENDING", label: "Pending", icon: <Clock className="h-3 w-3" /> },
];

const isEditable = (status: string) => ["DRAFT", "SCHEDULED"].includes(status);

export function CampaignRecipients({ campaignId, campaignStatus, totalRecipients, onRecipientsChanged }: Props) {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [addingNewsletter, setAddingNewsletter] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [contactLists, setContactLists] = useState<{ id: string; name: string; _count: { members: number } }[]>([]);
  const [selectedListId, setSelectedListId] = useState("");
  const [addingList, setAddingList] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchRecipients = useCallback(async () => {
    setLoading(true);
    try {
      const statusParam = activeTab !== "ALL" ? `&status=${activeTab}` : "";
      const res = await fetch(`/api/campaigns/${campaignId}/recipients?page=${page}&limit=20${statusParam}`);
      const json = (await res.json()) as {
        recipients?: Recipient[];
        pagination?: { totalPages: number; total: number };
      };
      setRecipients(json.recipients ?? []);
      setTotalPages(json.pagination?.totalPages ?? 1);
      setTotalCount(json.pagination?.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, [campaignId, page, activeTab]);

  useEffect(() => {
    void fetchRecipients();
  }, [fetchRecipients]);

  // Poll recipients while campaign is actively sending so statuses update in real-time
  useEffect(() => {
    if (campaignStatus !== "SENDING") return;
    const interval = setInterval(() => {
      void fetchRecipients();
    }, 3000);
    return () => clearInterval(interval);
  }, [campaignStatus, fetchRecipients]);

  // Load contact lists once for the selector
  useEffect(() => {
    if (!isEditable(campaignStatus)) return;
    void (async () => {
      const res = await fetch("/api/contact-lists");
      const json = (await res.json()) as { lists?: { id: string; name: string; _count: { members: number } }[] };
      setContactLists(json.lists ?? []);
    })();
  }, [campaignStatus]);

  // Reset to page 1 when tab changes
  const handleTabChange = (tab: FilterTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadMsg(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/recipients`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as {
        added?: number;
        skipped?: number;
        invalid?: number;
        error?: string;
      };
      if (json.error) {
        setUploadMsg(`Error: ${json.error}`);
      } else {
        setUploadMsg(
          `Added ${json.added ?? 0}${json.skipped ? `, skipped ${json.skipped} duplicates` : ""}${json.invalid ? `, ${json.invalid} invalid emails` : ""}`
        );
        onRecipientsChanged();
        void fetchRecipients();
      }
    } catch {
      setUploadMsg("Upload failed");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleAddFromList = async () => {
    if (!selectedListId) return;
    setAddingList(true);
    setUploadMsg(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/recipients/add-list`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listId: selectedListId }),
      });
      const json = (await res.json()) as { added?: number; skipped?: number; message?: string; error?: string };
      if (json.error) {
        setUploadMsg(`Error: ${json.error}`);
      } else {
        setUploadMsg(
          json.message ?? `Added ${json.added ?? 0}${json.skipped ? `, skipped ${json.skipped} duplicates` : ""}`
        );
        setSelectedListId("");
        onRecipientsChanged();
        void fetchRecipients();
      }
    } finally {
      setAddingList(false);
    }
  };

  const handleDelete = async (recipientId: string) => {
    setDeletingId(recipientId);
    try {
      await fetch(`/api/campaigns/${campaignId}/recipients/${recipientId}`, { method: "DELETE" });
      onRecipientsChanged();
      void fetchRecipients();
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddNewsletter = async () => {
    setAddingNewsletter(true);
    setUploadMsg(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/recipients/add-newsletter`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        added?: number;
        skipped?: number;
        message?: string;
        error?: string;
      };
      if (json.error) {
        setUploadMsg(`Error: ${json.error}`);
      } else {
        setUploadMsg(
          json.message ?? `Added ${json.added ?? 0}${json.skipped ? `, skipped ${json.skipped} duplicates` : ""}`
        );
        onRecipientsChanged();
        void fetchRecipients();
      }
    } finally {
      setAddingNewsletter(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border p-5">
      {/* Section header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">
          Recipients
          {totalRecipients > 0 && (
            <span className="text-muted-foreground ml-2 text-sm font-normal">
              ({totalRecipients.toLocaleString()} total)
            </span>
          )}
        </h2>

        {isEditable(campaignStatus) && (
          <div className="flex flex-wrap gap-2">
            <label>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.txt"
                className="sr-only"
                onChange={e => void handleFileUpload(e)}
              />
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-2 h-3.5 w-3.5" /> Upload CSV
              </Button>
            </label>
            <Button variant="outline" size="sm" onClick={() => void handleAddNewsletter()} disabled={addingNewsletter}>
              {addingNewsletter ? (
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              ) : (
                <UserPlus className="mr-2 h-3.5 w-3.5" />
              )}
              Add newsletter subscribers
            </Button>
          </div>
        )}
      </div>

      {/* Add from contact list */}
      {isEditable(campaignStatus) && contactLists.length > 0 && (
        <div className="bg-muted/40 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3">
          <List className="text-muted-foreground h-4 w-4 shrink-0" />
          <span className="text-sm font-medium">Add from contact list</span>
          <Select value={selectedListId} onValueChange={setSelectedListId}>
            <SelectTrigger className="h-8 w-56 text-xs">
              <SelectValue placeholder="Choose a list…" />
            </SelectTrigger>
            <SelectContent>
              {contactLists.map(l => (
                <SelectItem key={l.id} value={l.id}>
                  <span className="flex items-center gap-2">
                    {l.name}
                    <Badge variant="secondary" className="px-1.5 py-0 text-xs">
                      {l._count.members}
                    </Badge>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={() => void handleAddFromList()} disabled={addingList || !selectedListId}>
            {addingList ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
            Add contacts
          </Button>
        </div>
      )}

      {uploadMsg && <div className="bg-muted rounded-lg px-4 py-2 text-sm">{uploadMsg}</div>}

      {isEditable(campaignStatus) && (
        <p className="text-muted-foreground text-xs">
          CSV must have an <strong>email</strong> column. Optional: <strong>name</strong> and any custom variable
          columns (e.g. <code>company</code>) for use in {"{{variable}}"} template placeholders.
        </p>
      )}

      {/* Filter tabs — only show once we have sent data */}
      {!isEditable(campaignStatus) && totalRecipients > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === tab.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-8">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : recipients.length === 0 ? (
        <div className="text-muted-foreground rounded-lg border-2 border-dashed py-10 text-center text-sm">
          {activeTab === "ALL"
            ? isEditable(campaignStatus)
              ? "No recipients yet. Upload a CSV or add newsletter subscribers above."
              : "No recipients."
            : `No recipients with status "${activeTab}".`}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b text-left">
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Sent</th>
                  <th className="px-4 py-2.5 font-medium">
                    <span className="flex items-center gap-1">
                      <Mail className="h-3 w-3 text-blue-500" /> Opened
                    </span>
                  </th>
                  <th className="px-4 py-2.5 font-medium">
                    <span className="flex items-center gap-1">
                      <MousePointerClick className="h-3 w-3 text-purple-500" /> Clicked
                    </span>
                  </th>
                  {isEditable(campaignStatus) && <th className="px-4 py-2.5" />}
                </tr>
              </thead>
              <tbody>
                {recipients.map(r => (
                  <tr key={r.id} className="hover:bg-muted/30 border-b last:border-0">
                    <td className="px-4 py-2.5 font-medium">{r.email}</td>
                    <td className="text-muted-foreground px-4 py-2.5">{r.name ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={RECIPIENT_STATUS_COLORS[r.status] ?? "secondary"} className="text-xs">
                        {r.status}
                      </Badge>
                    </td>
                    <td className="text-muted-foreground px-4 py-2.5 text-xs">
                      {r.sentAt ? new Date(r.sentAt).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {r.openedAt ? (
                        <span className="flex items-center gap-1 text-blue-600">
                          <Mail className="h-3 w-3" />
                          {new Date(r.openedAt).toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {r.clickedAt ? (
                        <span className="flex items-center gap-1 text-purple-600">
                          <MousePointerClick className="h-3 w-3" />
                          {new Date(r.clickedAt).toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    {isEditable(campaignStatus) && (
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => void handleDelete(r.id)}
                          disabled={deletingId === r.id}
                          className="text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40"
                          title="Remove recipient"
                        >
                          {deletingId === r.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {totalCount.toLocaleString()} result{totalCount !== 1 ? "s" : ""} · Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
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
