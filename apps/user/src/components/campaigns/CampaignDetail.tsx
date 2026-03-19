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
  CalendarClock,
  FileText,
  ChevronLeft,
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

const STATUS_DOT: Record<string, string> = {
  DRAFT: "bg-muted-foreground",
  SCHEDULED: "bg-yellow-400",
  SENDING: "bg-blue-500 animate-pulse",
  SENT: "bg-green-500",
  FAILED: "bg-red-500",
  PAUSED: "bg-orange-400",
  CANCELED: "bg-red-400",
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

  // Poll campaign stats while sending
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
        json.success ? { ok: true, text: `Test sent to ${testEmailTo}` } : { ok: false, text: json.error ?? "Failed" }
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
      if (json.success) await fetchCampaign();
      else alert(json.error ?? "Action failed");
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
  const isEditable = ["DRAFT", "SCHEDULED"].includes(campaign.status);
  const sendProgress =
    campaign.totalRecipients > 0
      ? Math.round(((campaign.sentCount + campaign.failedCount) / campaign.totalRecipients) * 100)
      : 0;

  return (
    <div className="space-y-5 p-6 md:p-8">
      {/* Back */}
      <button
        onClick={() => router.push("/campaigns")}
        className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm"
      >
        <ChevronLeft className="h-4 w-4" /> All campaigns
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT[campaign.status] ?? "bg-muted-foreground"}`} />
            <h1 className="truncate text-xl font-bold">{campaign.name}</h1>
            <Badge variant={STATUS_COLORS[campaign.status] ?? "secondary"} className="text-xs">
              {campaign.status}
              {batchRunning && campaign.status === "SENDING" && <Loader2 className="ml-1 h-3 w-3 animate-spin" />}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-0.5 text-sm">{campaign.subject}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["DRAFT", "SCHEDULED", "PAUSED"].includes(campaign.status) && (
            <Button
              onClick={() => void doAction("send")}
              disabled={actionLoading || !campaign.templateId || campaign.totalRecipients === 0}
              size="sm"
            >
              {actionLoading ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="mr-1.5 h-3.5 w-3.5" />
              )}
              Send now
            </Button>
          )}
          {campaign.status === "SENDING" && (
            <Button variant="outline" size="sm" onClick={() => void doAction("pause")} disabled={actionLoading}>
              <Pause className="mr-1.5 h-3.5 w-3.5" /> Pause
            </Button>
          )}
          {isEditable && (
            <Button variant="outline" size="sm" onClick={() => router.push(`/campaigns/${campaignId}/edit`)}>
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
            </Button>
          )}
          {campaign.status !== "CANCELED" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTestEmailOpen(o => !o);
                setTestEmailMsg(null);
              }}
            >
              <FlaskConical className="mr-1.5 h-3.5 w-3.5" /> Test
            </Button>
          )}
          {!["SENT", "CANCELED"].includes(campaign.status) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void doAction("cancel")}
              disabled={actionLoading}
              className="text-destructive hover:text-destructive"
            >
              <X className="mr-1.5 h-3.5 w-3.5" /> Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Warnings */}
      {campaign.status === "DRAFT" && !campaign.templateId && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-2.5 text-sm text-yellow-800">
          No template selected — edit the campaign to pick one before sending.
        </div>
      )}
      {campaign.status === "DRAFT" && campaign.totalRecipients === 0 && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-2.5 text-sm text-yellow-800">
          No recipients yet — add them below before sending.
        </div>
      )}

      {/* Test email panel */}
      {testEmailOpen && (
        <div className="bg-muted/30 flex flex-wrap items-start gap-4 rounded-lg border p-4">
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-sm font-medium">Send a test email</p>
            <div className="flex max-w-sm gap-2">
              <Input
                type="email"
                placeholder="you@example.com"
                value={testEmailTo}
                onChange={e => setTestEmailTo(e.target.value)}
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
              <p className={`text-xs ${testEmailMsg.ok ? "text-green-600" : "text-destructive"}`}>
                {testEmailMsg.text}
              </p>
            )}
            <p className="text-muted-foreground text-xs">
              Variables like <code>{"{{name}}"}</code> are replaced with preview values.
            </p>
          </div>
        </div>
      )}

      {/* Progress bar (while sending) */}
      {campaign.status === "SENDING" && campaign.totalRecipients > 0 && (
        <div className="space-y-2 rounded-lg border px-4 py-3">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-medium">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" /> Sending…
            </span>
            <span className="text-muted-foreground text-xs">
              {campaign.sentCount + campaign.failedCount} / {campaign.totalRecipients}
              {batchProgress ? ` · ${batchProgress.remaining.toLocaleString()} remaining` : ""}
            </span>
          </div>
          <div className="bg-muted h-1.5 overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full transition-all duration-300"
              style={{ width: `${sendProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* ── Stats row ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          icon={<Users className="h-4 w-4" />}
          label="Recipients"
          value={campaign.totalRecipients.toLocaleString()}
        />
        <StatCard
          icon={<Send className="h-4 w-4 text-green-600" />}
          label="Delivered"
          value={campaign.sentCount.toLocaleString()}
          sub={campaign.totalRecipients > 0 ? `${deliveryRate}%` : undefined}
          colorClass="text-green-600"
        />
        <StatCard
          icon={<XCircle className="h-4 w-4 text-red-500" />}
          label="Failed"
          value={campaign.failedCount.toLocaleString()}
          colorClass="text-red-500"
        />
        <StatCard icon={<BarChart3 className="h-4 w-4 text-violet-600" />} label="Status" value={campaign.status} />
      </div>

      {/* ── Engagement analytics ── */}
      {isSentOrSending && (
        <div className="rounded-xl border">
          <div className="flex items-center gap-2 border-b px-5 py-3">
            <TrendingUp className="h-4 w-4 text-violet-600" />
            <h2 className="text-sm font-semibold">Engagement</h2>
            {campaign.trackingType === "NONE" && (
              <span className="text-muted-foreground text-xs">(tracking disabled)</span>
            )}
          </div>

          <div className="space-y-4 p-5">
            {/* Funnel bars */}
            <FunnelBar
              icon={<Send className="h-3 w-3 text-green-600" />}
              label="Delivered"
              count={campaign.sentCount}
              total={campaign.totalRecipients}
              pct={deliveryRate}
              color="bg-green-500"
            />
            {["OPENS", "ALL"].includes(campaign.trackingType) && (
              <FunnelBar
                icon={<Mail className="h-3 w-3 text-blue-600" />}
                label="Opened"
                count={campaign.openCount}
                total={campaign.sentCount}
                pct={openRate}
                color="bg-blue-500"
                sub="of delivered"
              />
            )}
            {["CLICKS", "ALL"].includes(campaign.trackingType) && (
              <FunnelBar
                icon={<MousePointerClick className="h-3 w-3 text-purple-600" />}
                label="Clicked"
                count={campaign.clickCount}
                total={campaign.sentCount}
                pct={clickRate}
                color="bg-purple-500"
                sub="of delivered"
              />
            )}
          </div>

          {/* Stat pills */}
          <div className="bg-border grid grid-cols-3 gap-px border-t sm:grid-cols-5">
            {[
              { label: "Open rate", value: `${openRate}%`, active: ["OPENS", "ALL"].includes(campaign.trackingType) },
              {
                label: "Click rate",
                value: `${clickRate}%`,
                active: ["CLICKS", "ALL"].includes(campaign.trackingType),
              },
              { label: "CTOR", value: `${clickToOpenRate}%`, active: campaign.trackingType === "ALL" },
              {
                label: "Fail rate",
                value:
                  campaign.totalRecipients > 0
                    ? `${Math.round((campaign.failedCount / campaign.totalRecipients) * 100)}%`
                    : "0%",
                active: true,
              },
              { label: "Unsubscribed", value: campaign.unsubscribeCount.toLocaleString(), active: true },
            ].map(s => (
              <div
                key={s.label}
                className={`bg-background px-4 py-3 text-center first:rounded-bl-xl last:rounded-br-xl ${!s.active ? "opacity-40" : ""}`}
              >
                <div className="text-muted-foreground text-xs">{s.label}</div>
                <div className="mt-0.5 text-base font-bold">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Details + Recipients side by side on large screens ── */}
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        {/* Details card */}
        <div className="h-fit rounded-xl border">
          <div className="border-b px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="text-muted-foreground h-3.5 w-3.5" /> Details
            </h2>
          </div>
          <div className="divide-y text-sm">
            <DetailRow label="Subject" value={campaign.subject} />
            {campaign.fromName && <DetailRow label="From" value={campaign.fromName} />}
            {campaign.replyTo && <DetailRow label="Reply-to" value={campaign.replyTo} />}
            <DetailRow label="Tracking" value={campaign.trackingType} />
            {campaign.scheduledAt && (
              <DetailRow label="Scheduled" value={new Date(campaign.scheduledAt).toLocaleString()} />
            )}
            {campaign.sentAt && <DetailRow label="Sent at" value={new Date(campaign.sentAt).toLocaleString()} />}
            <DetailRow label="Created" value={new Date(campaign.createdAt).toLocaleDateString()} />
          </div>
        </div>

        {/* Recipients panel */}
        <CampaignRecipients
          campaignId={campaignId}
          campaignStatus={campaign.status}
          totalRecipients={campaign.totalRecipients}
          onRecipientsChanged={fetchCampaign}
        />
      </div>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatCard({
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
    <div className="rounded-lg border p-3.5">
      <div className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs">
        {icon}
        {label}
      </div>
      <div className={`text-xl font-bold ${colorClass}`}>{value}</div>
      {sub && <p className="text-muted-foreground mt-0.5 text-xs">{sub}</p>}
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
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-medium">
          {icon}
          {label}
        </span>
        <span className="text-muted-foreground">
          {count.toLocaleString()} / {total.toLocaleString()}
          {sub ? ` · ${sub}` : ""} · <strong>{pct}%</strong>
        </span>
      </div>
      <div className="bg-muted h-2 overflow-hidden rounded-full">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2 px-4 py-2.5">
      <span className="text-muted-foreground w-20 shrink-0 text-xs">{label}</span>
      <span className="break-all text-xs font-medium">{value}</span>
    </div>
  );
}
