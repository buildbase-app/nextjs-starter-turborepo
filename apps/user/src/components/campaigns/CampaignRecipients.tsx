"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Upload, UserPlus, Loader2, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";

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

const isEditable = (status: string) => ["DRAFT", "SCHEDULED"].includes(status);

export function CampaignRecipients({ campaignId, campaignStatus, totalRecipients, onRecipientsChanged }: Props) {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [addingNewsletter, setAddingNewsletter] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchRecipients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/recipients?page=${page}&limit=20`);
      const json = (await res.json()) as {
        recipients?: Recipient[];
        pagination?: { totalPages: number };
      };
      setRecipients(json.recipients ?? []);
      setTotalPages(json.pagination?.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  }, [campaignId, page]);

  useEffect(() => {
    void fetchRecipients();
  }, [fetchRecipients]);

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
      const json = (await res.json()) as { added?: number; skipped?: number; invalid?: number; error?: string };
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
    // reset file input
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleAddNewsletter = async () => {
    setAddingNewsletter(true);
    setUploadMsg(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/recipients/add-newsletter`, {
        method: "POST",
      });
      const json = (await res.json()) as { added?: number; skipped?: number; message?: string; error?: string };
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
    <div className="space-y-4">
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

      {uploadMsg && <div className="bg-muted rounded-lg px-4 py-2 text-sm">{uploadMsg}</div>}

      {isEditable(campaignStatus) && (
        <p className="text-muted-foreground text-xs">
          CSV must have an <strong>email</strong> column. Optional: <strong>name</strong> and any custom variable
          columns (e.g. <code>company</code>) for use in {"{{variable}}"} template placeholders.
        </p>
      )}

      {loading ? (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-8">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : recipients.length === 0 ? (
        <div className="text-muted-foreground rounded-lg border-2 border-dashed py-10 text-center text-sm">
          No recipients yet. {isEditable(campaignStatus) && "Upload a CSV or add newsletter subscribers above."}
        </div>
      ) : (
        <>
          <div className="rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b text-left">
                  <th className="px-4 py-2 font-medium">Email</th>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Sent</th>
                  <th className="px-4 py-2 font-medium">Opened</th>
                  <th className="px-4 py-2 font-medium">Clicked</th>
                </tr>
              </thead>
              <tbody>
                {recipients.map(r => (
                  <tr key={r.id} className="hover:bg-muted/30 border-b last:border-0">
                    <td className="px-4 py-2">{r.email}</td>
                    <td className="text-muted-foreground px-4 py-2">{r.name || "—"}</td>
                    <td className="px-4 py-2">
                      <Badge variant={RECIPIENT_STATUS_COLORS[r.status] ?? "secondary"} className="text-xs">
                        {r.status}
                      </Badge>
                    </td>
                    <td className="text-muted-foreground px-4 py-2 text-xs">
                      {r.sentAt ? new Date(r.sentAt).toLocaleString() : "—"}
                    </td>
                    <td className="text-muted-foreground px-4 py-2 text-xs">
                      {r.openedAt ? new Date(r.openedAt).toLocaleTimeString() : "—"}
                    </td>
                    <td className="text-muted-foreground px-4 py-2 text-xs">
                      {r.clickedAt ? new Date(r.clickedAt).toLocaleTimeString() : "—"}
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
