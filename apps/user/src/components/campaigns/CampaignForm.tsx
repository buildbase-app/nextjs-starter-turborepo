"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Input } from "@cms/ui/components/ui/input";
import { Label } from "@cms/ui/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@cms/ui/components/ui/select";

interface Template {
  id: string;
  name: string;
  subject: string;
}

interface CampaignFormProps {
  campaignId?: string;
  initialData?: {
    name?: string;
    subject?: string;
    fromName?: string;
    replyTo?: string;
    templateId?: string;
    trackingType?: string;
    scheduledAt?: string;
  };
}

export function CampaignForm({ campaignId, initialData }: CampaignFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditing = Boolean(campaignId);

  // Pre-fill from URL query params when creating from a template
  const paramTemplateId = searchParams.get("templateId") ?? "";
  const paramSubject = searchParams.get("subject") ?? "";

  const [name, setName] = useState(initialData?.name ?? "");
  const [subject, setSubject] = useState(initialData?.subject ?? paramSubject);
  const [fromName, setFromName] = useState(initialData?.fromName ?? "");
  const [replyTo, setReplyTo] = useState(initialData?.replyTo ?? "");
  const [templateId, setTemplateId] = useState(initialData?.templateId ?? paramTemplateId);
  const [trackingType, setTrackingType] = useState(initialData?.trackingType ?? "ALL");
  const [scheduledAt, setScheduledAt] = useState(initialData?.scheduledAt ?? "");

  const [templates, setTemplates] = useState<Template[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch("/api/email-templates?limit=100");
      const json = (await res.json()) as { success?: boolean; data?: { data?: Template[] } };
      if (json.success) setTemplates(json.data?.data ?? []);
    } catch {
      /* non-fatal */
    } finally {
      setLoadingTemplates(false);
    }
  }, []);

  useEffect(() => {
    void fetchTemplates();
  }, [fetchTemplates]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        name,
        subject,
        fromName: fromName || null,
        replyTo: replyTo || null,
        templateId: templateId || null,
        trackingType,
        scheduledAt: scheduledAt || null,
      };

      const res = await fetch(isEditing ? `/api/campaigns/${campaignId}` : "/api/campaigns", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to save campaign");
        return;
      }

      const id = campaignId ?? json.id;
      router.push(`/campaigns/${id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={e => void handleSubmit(e)} className="mx-auto max-w-2xl space-y-6 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-bold">{isEditing ? "Edit Campaign" : "New Campaign"}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {isEditing ? "Update campaign details" : "Set up your email campaign"}
        </p>
      </div>

      {error && <div className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">{error}</div>}

      {/* Name */}
      <div className="space-y-1.5">
        <Label htmlFor="name">Campaign name *</Label>
        <Input
          id="name"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Black Friday Sale"
          required
        />
      </div>

      {/* Subject */}
      <div className="space-y-1.5">
        <Label htmlFor="subject">Email subject *</Label>
        <Input
          id="subject"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="Don't miss our biggest sale of the year!"
          required
        />
      </div>

      {/* Template */}
      <div className="space-y-1.5">
        <Label>Email template</Label>
        {loadingTemplates ? (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading templates…
          </div>
        ) : (
          <Select value={templateId} onValueChange={setTemplateId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a template" />
            </SelectTrigger>
            <SelectContent>
              {templates.map(t => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <p className="text-muted-foreground text-xs">
          Template HTML will be used as the email body. Variables like {"{{name}}"} are replaced per recipient.
        </p>
      </div>

      {/* Tracking */}
      <div className="space-y-1.5">
        <Label>Tracking</Label>
        <Select value={trackingType} onValueChange={setTrackingType}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Track opens &amp; clicks</SelectItem>
            <SelectItem value="OPENS">Track opens only</SelectItem>
            <SelectItem value="CLICKS">Track clicks only</SelectItem>
            <SelectItem value="NONE">No tracking</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* From name */}
      <div className="space-y-1.5">
        <Label htmlFor="fromName">From name (optional)</Label>
        <Input id="fromName" value={fromName} onChange={e => setFromName(e.target.value)} placeholder="Acme Team" />
      </div>

      {/* Reply to */}
      <div className="space-y-1.5">
        <Label htmlFor="replyTo">Reply-to email (optional)</Label>
        <Input
          id="replyTo"
          type="email"
          value={replyTo}
          onChange={e => setReplyTo(e.target.value)}
          placeholder="support@example.com"
        />
      </div>

      {/* Schedule */}
      <div className="space-y-1.5">
        <Label htmlFor="scheduledAt">Schedule (optional)</Label>
        <Input
          id="scheduledAt"
          type="datetime-local"
          value={scheduledAt}
          onChange={e => setScheduledAt(e.target.value)}
        />
        <p className="text-muted-foreground text-xs">Leave blank to keep as a draft.</p>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isEditing ? "Save changes" : "Create campaign"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
