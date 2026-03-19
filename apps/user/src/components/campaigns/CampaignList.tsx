"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Megaphone, Trash2, Eye, Loader2 } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";

interface Campaign {
  id: string;
  name: string;
  subject: string;
  status: string;
  trackingType: string;
  totalRecipients: number;
  sentCount: number;
  openCount: number;
  clickCount: number;
  createdAt: string;
  scheduledAt?: string;
  sentAt?: string;
}

const STATUS_COLORS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  DRAFT: "outline",
  SCHEDULED: "secondary",
  SENDING: "default",
  SENT: "default",
  FAILED: "destructive",
  PAUSED: "secondary",
  CANCELED: "destructive",
};

export function CampaignList() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/campaigns");
      const json = (await res.json()) as { campaigns?: Campaign[]; error?: string };
      if (json.error) {
        setError(json.error);
      } else {
        setCampaigns(json.campaigns ?? []);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCampaigns();
  }, [fetchCampaigns]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete campaign "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
      setCampaigns(prev => prev.filter(c => c.id !== id));
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-24">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading campaigns…
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-16 text-center">
        <p className="text-destructive mb-4">{error}</p>
        <Button variant="outline" onClick={fetchCampaigns}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Campaigns</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {campaigns.length} campaign{campaigns.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={() => router.push("/campaigns/new")}>
          <Plus className="mr-2 h-4 w-4" /> New campaign
        </Button>
      </div>

      {campaigns.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed py-20 text-center">
          <Megaphone className="text-muted-foreground/40 mx-auto mb-4 h-10 w-10" />
          <p className="mb-1 font-medium">No campaigns yet</p>
          <p className="text-muted-foreground mb-6 text-sm">
            Create your first campaign to send emails to multiple recipients
          </p>
          <Button onClick={() => router.push("/campaigns/new")}>
            <Plus className="mr-2 h-4 w-4" /> Create campaign
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b text-left">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Subject</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Recipients</th>
                <th className="px-4 py-3 text-right font-medium">Sent</th>
                <th className="px-4 py-3 text-right font-medium">Opens</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map(campaign => (
                <tr key={campaign.id} className="hover:bg-muted/30 border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{campaign.name}</td>
                  <td className="text-muted-foreground max-w-xs truncate px-4 py-3">{campaign.subject}</td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_COLORS[campaign.status] ?? "secondary"}>{campaign.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">{campaign.totalRecipients.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">{campaign.sentCount.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    {campaign.sentCount > 0 ? `${Math.round((campaign.openCount / campaign.sentCount) * 100)}%` : "—"}
                  </td>
                  <td className="text-muted-foreground px-4 py-3">
                    {new Date(campaign.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/campaigns/${campaign.id}`)}
                        title="View"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDelete(campaign.id, campaign.name)}
                        title="Delete"
                        disabled={deletingId === campaign.id}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        {deletingId === campaign.id ? (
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
