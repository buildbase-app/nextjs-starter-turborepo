"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Pause, X, Pencil, Loader2, Mail, MousePointerClick, Users, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";
import { CampaignRecipients } from "./CampaignRecipients";

interface Campaign {
  id: string;
  name: string;
  subject: string;
  fromName?: string;
  replyTo?: string;
  status: string;
  trackingType: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  openCount: number;
  clickCount: number;
  templateId?: string;
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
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

export function CampaignDetail({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ processed: number; remaining: number } | null>(null);
  const batchStopRef = useRef(false);

  const fetchCampaign = useCallback(async () => {
    try {
      const res = await fetch(`/api/campaigns/${campaignId}`);
      const json = (await res.json()) as Campaign & { error?: string };
      if (!json.error) setCampaign(json);
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    void fetchCampaign();
  }, [fetchCampaign]);

  // Auto-run batch processing when status=SENDING
  useEffect(() => {
    if (campaign?.status !== "SENDING" || batchRunning) return;

    batchStopRef.current = false;
    setBatchRunning(true);

    const runBatches = async () => {
      try {
        while (!batchStopRef.current) {
          const res = await fetch(`/api/campaigns/${campaignId}/process-batch`, { method: "POST" });
          const json = (await res.json()) as {
            success: boolean;
            processed?: number;
            remaining?: number;
            completed?: boolean;
            message?: string;
          };

          if (!json.success) break;

          setBatchProgress({ processed: json.processed ?? 0, remaining: json.remaining ?? 0 });

          if (json.completed) {
            await fetchCampaign();
            break;
          }

          // Small pause between batches to avoid hammering the server
          await new Promise(r => setTimeout(r, 500));
        }
      } finally {
        setBatchRunning(false);
        setBatchProgress(null);
      }
    };

    void runBatches();
  }, [campaign?.status, campaignId, fetchCampaign, batchRunning]);

  const doAction = async (action: "send" | "pause" | "resume" | "cancel") => {
    if (!campaign) return;
    setActionLoading(true);
    if (action === "pause") batchStopRef.current = true;

    try {
      const res = await fetch(`/api/campaigns/${campaignId}/${action}`, { method: "POST" });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (json.success) {
        await fetchCampaign();
      } else {
        alert(json.error ?? "Action failed");
      }
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-24">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading…
      </div>
    );
  }

  if (!campaign) {
    return <div className="text-muted-foreground py-24 text-center">Campaign not found.</div>;
  }

  const openRate = campaign.sentCount > 0 ? ((campaign.openCount / campaign.sentCount) * 100).toFixed(1) : null;
  const clickRate = campaign.sentCount > 0 ? ((campaign.clickCount / campaign.sentCount) * 100).toFixed(1) : null;

  return (
    <div className="space-y-6 p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{campaign.name}</h1>
            <Badge variant={STATUS_COLORS[campaign.status] ?? "secondary"}>
              {campaign.status}
              {batchRunning && campaign.status === "SENDING" && <Loader2 className="ml-1 h-3 w-3 animate-spin" />}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">{campaign.subject}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["DRAFT", "SCHEDULED", "PAUSED"].includes(campaign.status) && (
            <Button
              onClick={() => void doAction("send")}
              disabled={actionLoading || !campaign.templateId || campaign.totalRecipients === 0}
            >
              {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
              Send
            </Button>
          )}
          {campaign.status === "SENDING" && (
            <Button variant="outline" onClick={() => void doAction("pause")} disabled={actionLoading}>
              <Pause className="mr-2 h-4 w-4" /> Pause
            </Button>
          )}
          {!["SENT", "CANCELED"].includes(campaign.status) && (
            <Button variant="outline" onClick={() => void doAction("cancel")} disabled={actionLoading}>
              <X className="mr-2 h-4 w-4" /> Cancel
            </Button>
          )}
          {["DRAFT", "SCHEDULED"].includes(campaign.status) && (
            <Button variant="outline" onClick={() => router.push(`/campaigns/${campaignId}/edit`)}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </Button>
          )}
        </div>
      </div>

      {/* Progress bar (while sending) */}
      {campaign.status === "SENDING" && campaign.totalRecipients > 0 && (
        <div className="space-y-2 rounded-lg border p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Sending…</span>
            <span className="text-muted-foreground">
              {campaign.sentCount + campaign.failedCount} / {campaign.totalRecipients}
            </span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.round(((campaign.sentCount + campaign.failedCount) / campaign.totalRecipients) * 100)}%`,
              }}
            />
          </div>
          {batchProgress && (
            <p className="text-muted-foreground text-xs">{batchProgress.remaining.toLocaleString()} remaining…</p>
          )}
        </div>
      )}

      {/* Send warnings */}
      {campaign.status === "DRAFT" && !campaign.templateId && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          No template selected. Edit the campaign to pick a template before sending.
        </div>
      )}
      {campaign.status === "DRAFT" && campaign.totalRecipients === 0 && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          No recipients added yet. Add recipients below before sending.
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
        <MetricCard icon={<Users className="h-4 w-4" />} label="Total" value={campaign.totalRecipients} />
        <MetricCard
          icon={<CheckCircle2 className="h-4 w-4 text-green-600" />}
          label="Sent"
          value={campaign.sentCount}
          colorClass="text-green-600"
        />
        <MetricCard
          icon={<XCircle className="h-4 w-4 text-red-500" />}
          label="Failed"
          value={campaign.failedCount}
          colorClass="text-red-500"
        />
        <MetricCard
          icon={<Mail className="h-4 w-4 text-blue-600" />}
          label="Opens"
          value={openRate ? `${openRate}%` : campaign.openCount}
          colorClass="text-blue-600"
        />
        <MetricCard
          icon={<MousePointerClick className="h-4 w-4 text-purple-600" />}
          label="Clicks"
          value={clickRate ? `${clickRate}%` : campaign.clickCount}
          colorClass="text-purple-600"
        />
      </div>

      {/* Campaign details */}
      <div className="space-y-2 rounded-lg border p-4 text-sm">
        <h2 className="mb-3 font-semibold">Details</h2>
        <DetailRow label="Subject" value={campaign.subject} />
        {campaign.fromName && <DetailRow label="From name" value={campaign.fromName} />}
        {campaign.replyTo && <DetailRow label="Reply-to" value={campaign.replyTo} />}
        <DetailRow label="Tracking" value={campaign.trackingType} />
        {campaign.scheduledAt && (
          <DetailRow label="Scheduled" value={new Date(campaign.scheduledAt).toLocaleString()} />
        )}
        {campaign.sentAt && <DetailRow label="Sent at" value={new Date(campaign.sentAt).toLocaleString()} />}
        <DetailRow label="Created" value={new Date(campaign.createdAt).toLocaleString()} />
      </div>

      {/* Recipients */}
      <CampaignRecipients
        campaignId={campaignId}
        campaignStatus={campaign.status}
        totalRecipients={campaign.totalRecipients}
        onRecipientsChanged={fetchCampaign}
      />
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  colorClass = "",
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  colorClass?: string;
}) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs">
        {icon}
        {label}
      </div>
      <div className={`text-2xl font-bold ${colorClass}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-muted-foreground w-24 shrink-0">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
