"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Megaphone, Mail, User, Reply, BarChart3, CalendarClock, ChevronLeft, Eye } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Input } from "@cms/ui/components/ui/input";
import { Label } from "@cms/ui/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@cms/ui/components/ui/select";
import { Badge } from "@cms/ui/components/ui/badge";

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
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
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

  // Fetch and render HTML preview whenever selected template changes
  useEffect(() => {
    if (!templateId) {
      setPreviewHtml(null);
      return;
    }
    let cancelled = false;
    setLoadingPreview(true);
    setPreviewHtml(null);

    (async () => {
      try {
        // Step 1: fetch template to get its design JSON
        const tRes = await fetch(`/api/email-templates/${templateId}`);
        const tJson = (await tRes.json()) as {
          success?: boolean;
          data?: { html?: string; design?: string };
        };
        if (cancelled) return;

        const design = tJson.data?.design;

        // Step 2: if design JSON exists, render it to HTML via the render endpoint
        if (design) {
          let nodes: unknown[];
          try {
            nodes = JSON.parse(design) as unknown[];
          } catch {
            nodes = [];
          }

          if (Array.isArray(nodes) && nodes.length > 0) {
            const rRes = await fetch("/api/export/render", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ nodes }),
            });
            const rJson = (await rRes.json()) as { html?: string; error?: string };
            if (!cancelled) setPreviewHtml(rJson.html ?? null);
            return;
          }
        }

        // Fallback: use stored html field if available
        if (!cancelled) setPreviewHtml(tJson.data?.html ?? null);
      } catch {
        if (!cancelled) setPreviewHtml(null);
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [templateId]);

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
      router.push(`/campaigns/${campaignId ?? json.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const selectedTemplate = templates.find(t => t.id === templateId);

  return (
    <div className="p-6 md:p-8">
      {/* Page header */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-muted-foreground hover:text-foreground mb-3 flex items-center gap-1 text-sm"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
            <Megaphone className="text-primary h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{isEditing ? "Edit Campaign" : "New Campaign"}</h1>
            <p className="text-muted-foreground text-sm">
              {isEditing ? "Update your campaign settings" : "Configure and launch your email campaign"}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={e => void handleSubmit(e)}>
        {error && <div className="bg-destructive/10 text-destructive mb-4 rounded-lg px-4 py-3 text-sm">{error}</div>}

        {/* Two-column layout: main content + sidebar settings */}
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          {/* ── Left: primary content ── */}
          <div className="space-y-5">
            {/* Identity card */}
            <div className="rounded-xl border">
              <div className="border-b px-5 py-3">
                <h2 className="text-sm font-semibold">Campaign identity</h2>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="flex items-center gap-1.5 text-sm">
                    <Megaphone className="text-muted-foreground h-3.5 w-3.5" />
                    Campaign name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Black Friday Sale"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="subject" className="flex items-center gap-1.5 text-sm">
                    <Mail className="text-muted-foreground h-3.5 w-3.5" />
                    Email subject <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="subject"
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="Don't miss our biggest sale!"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Template card */}
            <div className="rounded-xl border">
              <div className="border-b px-5 py-3">
                <h2 className="text-sm font-semibold">Email template</h2>
              </div>
              <div className="p-5">
                {loadingTemplates ? (
                  <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading templates…
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Select value={templateId} onValueChange={setTemplateId}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a template…" />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map(t => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedTemplate && (
                      <p className="text-muted-foreground text-xs">
                        Default subject: <span className="font-medium">{selectedTemplate.subject}</span>
                      </p>
                    )}
                    {templates.length === 0 && (
                      <p className="text-muted-foreground text-xs">
                        No templates yet.{" "}
                        <button
                          type="button"
                          className="text-primary underline"
                          onClick={() => router.push("/email-templates")}
                        >
                          Create one
                        </button>{" "}
                        first.
                      </p>
                    )}
                    <p className="text-muted-foreground text-xs">
                      Variables like <code className="bg-muted rounded px-1">{"{{name}}"}</code> are replaced per
                      recipient.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Template preview */}
            {(templateId || loadingPreview) && (
              <div className="rounded-xl border">
                <div className="flex items-center justify-between border-b px-5 py-3">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Eye className="text-muted-foreground h-3.5 w-3.5" />
                    Template preview
                  </h2>
                  {selectedTemplate && (
                    <button
                      type="button"
                      onClick={() => router.push(`/email-templates/${selectedTemplate.id}`)}
                      className="text-muted-foreground hover:text-foreground text-xs underline"
                    >
                      Edit template
                    </button>
                  )}
                </div>
                <div className="relative overflow-hidden rounded-b-xl bg-gray-50">
                  {loadingPreview ? (
                    <div className="text-muted-foreground flex h-48 items-center justify-center gap-2 text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading preview…
                    </div>
                  ) : previewHtml ? (
                    <iframe
                      srcDoc={previewHtml}
                      sandbox="allow-same-origin"
                      className="h-[560px] w-full border-0"
                      title="Email template preview"
                    />
                  ) : (
                    <div className="text-muted-foreground flex h-48 items-center justify-center text-sm">
                      No HTML content in this template.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── Right: settings sidebar ── */}
          <div className="space-y-5">
            {/* Sender card */}
            <div className="rounded-xl border">
              <div className="border-b px-5 py-3">
                <h2 className="text-sm font-semibold">Sender</h2>
              </div>
              <div className="space-y-4 p-5">
                <div className="space-y-1.5">
                  <Label htmlFor="fromName" className="flex items-center gap-1.5 text-sm">
                    <User className="text-muted-foreground h-3.5 w-3.5" />
                    From name
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                      optional
                    </Badge>
                  </Label>
                  <Input
                    id="fromName"
                    value={fromName}
                    onChange={e => setFromName(e.target.value)}
                    placeholder="Acme Team"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="replyTo" className="flex items-center gap-1.5 text-sm">
                    <Reply className="text-muted-foreground h-3.5 w-3.5" />
                    Reply-to email
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                      optional
                    </Badge>
                  </Label>
                  <Input
                    id="replyTo"
                    type="email"
                    value={replyTo}
                    onChange={e => setReplyTo(e.target.value)}
                    placeholder="support@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Tracking card */}
            <div className="rounded-xl border">
              <div className="border-b px-5 py-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <BarChart3 className="text-muted-foreground h-3.5 w-3.5" /> Tracking
                </h2>
              </div>
              <div className="p-5">
                <Select value={trackingType} onValueChange={setTrackingType}>
                  <SelectTrigger className="w-full">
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
            </div>

            {/* Schedule card */}
            <div className="rounded-xl border">
              <div className="border-b px-5 py-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <CalendarClock className="text-muted-foreground h-3.5 w-3.5" /> Schedule
                  <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                    optional
                  </Badge>
                </h2>
              </div>
              <div className="space-y-1.5 p-5">
                <Input
                  id="scheduledAt"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={e => setScheduledAt(e.target.value)}
                />
                <p className="text-muted-foreground text-xs">Leave blank to save as draft.</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button type="submit" disabled={saving} className="flex-1">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Save changes" : "Create campaign"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()} disabled={saving}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
