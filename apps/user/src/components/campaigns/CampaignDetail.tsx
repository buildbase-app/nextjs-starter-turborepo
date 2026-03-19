"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  Pause,
  X,
  Pencil,
  Loader2,
  Mail,
  MousePointerClick,
  Users,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Send,
  BarChart3,
  FlaskConical,
} from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";
import { Input } from "@cms/ui/components/ui/input";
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
  unsubscribeCount: number;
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
  const [testEmailOpen, setTestEmailOpen] = useState(false);
  const [testEmailTo, setTestEmailTo] = useState("");
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [testEmailMsg, setTestEmailMsg] = useState<{ ok: boolean; text: string } | null>(null);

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

  // Poll campaign stats while sending so progress bar stays live
  useEffect(() => {
    if (campaign?.status !== "SENDING") return;
    const interval = setInterval(() => {
      void fetchCampaign();
    }, 3000);
    return () => clearInterval(interval);
  }, [campaign?.status, fetchCampaign]);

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

          await new Promise(r => setTimeout(r, 500));
        }
      } finally {
        setBatchRunning(false);
        setBatchProgress(null);
      }
    };

    void runBatches();
  }, [campaign?.status, campaignId, fetchCampaign, batchRunning]);

  const sendTestEmail = async () => {
    if (!testEmailTo.includes("@")) return;
    setTestEmailLoading(true);
    setTestEmailMsg(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/test-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testEmailTo }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      setTestEmailMsg(
        json.success
          ? { ok: true, text: `Test email sent to ${testEmailTo}` }
          : { ok: false, text: json.error ?? "Failed to send test email" }
      );
    } catch {
      setTestEmailMsg({ ok: false, text: "Network error" });
    } finally {
      setTestEmailLoading(false);
    }
  };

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

  const deliveryRate =
    campaign.totalRecipients > 0 ? Math.round((campaign.sentCount / campaign.totalRecipients) * 100) : 0;
  const openRate = campaign.sentCount > 0 ? Math.round((campaign.openCount / campaign.sentCount) * 100) : 0;
  const clickRate = campaign.sentCount > 0 ? Math.round((campaign.clickCount / campaign.sentCount) * 100) : 0;
  const clickToOpenRate = campaign.openCount > 0 ? Math.round((campaign.clickCount / campaign.openCount) * 100) : 0;

  const isSentOrSending = ["SENT", "SENDING", "PAUSED"].includes(campaign.status);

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
          {campaign.status !== "CANCELED" && (
            <Button
              variant="outline"
              onClick={() => {
                setTestEmailOpen(o => !o);
                setTestEmailMsg(null);
              }}
            >
              <FlaskConical className="mr-2 h-4 w-4" /> Send Test
            </Button>
          )}
        </div>
      </div>

      {/* Test email panel */}
      {testEmailOpen && (
        <div className="bg-muted/30 space-y-3 rounded-lg border p-4">
          <p className="text-sm font-medium">Send a test email</p>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="you@example.com"
              value={testEmailTo}
              onChange={e => setTestEmailTo(e.target.value)}
              className="max-w-xs"
            />
            <Button
              size="sm"
              onClick={() => void sendTestEmail()}
              disabled={testEmailLoading || !testEmailTo.includes("@")}
            >
              {testEmailLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send"}
            </Button>
          </div>
          {testEmailMsg && (
            <p className={`text-xs ${testEmailMsg.ok ? "text-green-600" : "text-destructive"}`}>{testEmailMsg.text}</p>
          )}
          <p className="text-muted-foreground text-xs">
            Template variables will be replaced with preview values (e.g. <code>{"{{name}}"}</code> → "Preview User").
          </p>
        </div>
      )}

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

      {/* Warnings */}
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

      {/* ── Overview metrics ── */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MetricCard
          icon={<Users className="h-4 w-4" />}
          label="Total recipients"
          value={campaign.totalRecipients.toLocaleString()}
        />
        <MetricCard
          icon={<Send className="h-4 w-4 text-green-600" />}
          label="Delivered"
          value={campaign.sentCount.toLocaleString()}
          sub={campaign.totalRecipients > 0 ? `${deliveryRate}% delivery rate` : undefined}
          colorClass="text-green-600"
        />
        <MetricCard
          icon={<XCircle className="h-4 w-4 text-red-500" />}
          label="Failed"
          value={campaign.failedCount.toLocaleString()}
          colorClass="text-red-500"
        />
        <MetricCard icon={<BarChart3 className="h-4 w-4 text-violet-600" />} label="Status" value={campaign.status} />
      </div>

      {/* ── Engagement / tracking analytics ── */}
      {isSentOrSending && (
        <div className="space-y-5 rounded-xl border p-5">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-violet-600" />
            <h2 className="font-semibold">Engagement Analytics</h2>
            {campaign.trackingType === "NONE" && (
              <span className="text-muted-foreground text-xs">(tracking disabled)</span>
            )}
          </div>

          {/* Funnel bars */}
          <div className="space-y-4">
            {/* Delivery */}
            <FunnelBar
              icon={<Send className="h-3.5 w-3.5 text-green-600" />}
              label="Delivered"
              count={campaign.sentCount}
              total={campaign.totalRecipients}
              pct={deliveryRate}
              color="bg-green-500"
            />

            {/* Opens */}
            {["OPENS", "ALL"].includes(campaign.trackingType) && (
              <FunnelBar
                icon={<Mail className="h-3.5 w-3.5 text-blue-600" />}
                label="Opened"
                count={campaign.openCount}
                total={campaign.sentCount}
                pct={openRate}
                color="bg-blue-500"
                sub="of delivered"
              />
            )}

            {/* Clicks */}
            {["CLICKS", "ALL"].includes(campaign.trackingType) && (
              <FunnelBar
                icon={<MousePointerClick className="h-3.5 w-3.5 text-purple-600" />}
                label="Clicked"
                count={campaign.clickCount}
                total={campaign.sentCount}
                pct={clickRate}
                color="bg-purple-500"
                sub="of delivered"
              />
            )}

            {/* CTOR — only show if both opens and clicks are tracked */}
            {campaign.trackingType === "ALL" && campaign.openCount > 0 && (
              <div className="border-t pt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-orange-500" />
                    Click-to-open rate
                  </span>
                  <span className="font-semibold text-orange-600">{clickToOpenRate}%</span>
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  {campaign.clickCount} clicks out of {campaign.openCount} opens
                </p>
              </div>
            )}
          </div>

          {/* Stat cards row */}
          <div className="grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-5">
            <SmallStat
              label="Open rate"
              value={`${openRate}%`}
              active={["OPENS", "ALL"].includes(campaign.trackingType)}
            />
            <SmallStat
              label="Click rate"
              value={`${clickRate}%`}
              active={["CLICKS", "ALL"].includes(campaign.trackingType)}
            />
            <SmallStat label="CTOR" value={`${clickToOpenRate}%`} active={campaign.trackingType === "ALL"} />
            <SmallStat
              label="Fail rate"
              value={
                campaign.totalRecipients > 0
                  ? `${Math.round((campaign.failedCount / campaign.totalRecipients) * 100)}%`
                  : "0%"
              }
              active
            />
            <SmallStat label="Unsubscribed" value={campaign.unsubscribeCount.toLocaleString()} active />
          </div>
        </div>
      )}

      {/* ── Campaign details ── */}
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

      {/* ── Recipients ── */}
      <CampaignRecipients
        campaignId={campaignId}
        campaignStatus={campaign.status}
        totalRecipients={campaign.totalRecipients}
        onRecipientsChanged={fetchCampaign}
      />
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function MetricCard({
  icon,
  label,
  value,
  sub,
  colorClass = "",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  colorClass?: string;
}) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs">
        {icon}
        {label}
      </div>
      <div className={`text-2xl font-bold ${colorClass}`}>{value}</div>
      {sub && <p className="text-muted-foreground mt-1 text-xs">{sub}</p>}
    </div>
  );
}

function FunnelBar({
  icon,
  label,
  count,
  total,
  pct,
  color,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  total: number;
  pct: number;
  color: string;
  sub?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-medium">
          {icon}
          {label}
        </span>
        <span className="text-muted-foreground text-xs">
          {count.toLocaleString()} / {total.toLocaleString()}
          {sub && <> · {sub}</>}
        </span>
      </div>
      <div className="bg-muted h-2.5 overflow-hidden rounded-full">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="text-right text-xs font-semibold">{pct}%</div>
    </div>
  );
}

function SmallStat({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={`rounded-lg p-3 text-center ${active ? "bg-muted/60" : "bg-muted/20 opacity-40"}`}>
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="mt-0.5 text-lg font-bold">{value}</div>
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
