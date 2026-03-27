"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Mail, Trash2, Copy, Pencil, Loader2, Megaphone } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { StarterTemplatesDialog } from "./StarterTemplatesDialog";

interface TemplateItem {
  id: string;
  name: string;
  subject: string;
  category: string;
  updatedAt: string;
  isActive: boolean;
  html?: string;
}

export function TemplateList() {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showStarterDialog, setShowStarterDialog] = useState(false);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/email-templates");
      const json = await res.json();
      if (json.success) {
        setTemplates(json.data?.data ?? []);
      } else {
        setError(json.message ?? "Failed to load templates");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTemplates();
  }, [fetchTemplates]);

  const createBlank = useCallback(
    async (design?: unknown, name?: string) => {
      try {
        const res = await fetch("/api/email-templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name ?? "Untitled email",
            design: design ? JSON.stringify(design) : "[]",
          }),
        });
        const json = await res.json();
        if (json.success && json.data?.id) {
          router.push(`/email-templates/${json.data.id}`);
        }
      } catch {
        /* swallow */
      }
    },
    [router]
  );

  const handleStarterSelect = useCallback(
    (design: unknown, name: string) => {
      setShowStarterDialog(false);
      void createBlank(design, name);
    },
    [createBlank]
  );

  const handleDuplicate = async (t: TemplateItem) => {
    try {
      const full = await fetch(`/api/email-templates/${t.id}`).then(r => r.json());
      if (!full.success) return;
      const res = await fetch("/api/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `${t.name} (copy)`, subject: t.subject, design: full.data.design }),
      });
      const json = await res.json();
      if (json.success) void fetchTemplates();
    } catch {
      /* swallow */
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this template? This cannot be undone.")) return;
    try {
      await fetch(`/api/email-templates/${id}`, { method: "DELETE" });
      setTemplates(prev => prev.filter(t => t.id !== id));
    } catch {
      /* swallow */
    }
  };

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-24">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading templates…
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-16 text-center">
        <p className="text-destructive mb-4">{error}</p>
        <Button variant="outline" onClick={fetchTemplates}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="p-6 md:p-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Email Templates</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {templates.length} template{templates.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Button onClick={() => setShowStarterDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New template
          </Button>
        </div>

        {templates.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed py-20 text-center">
            <Mail className="text-muted-foreground/40 mx-auto mb-4 h-10 w-10" />
            <p className="mb-1 font-medium">No templates yet</p>
            <p className="text-muted-foreground mb-6 text-sm">Create your first email template to get started</p>
            <Button onClick={() => setShowStarterDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create template
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {templates.map(t => (
              <TemplateCard
                key={t.id}
                template={t}
                onEdit={() => router.push(`/email-templates/${t.id}`)}
                onDuplicate={() => void handleDuplicate(t)}
                onDelete={() => void handleDelete(t.id)}
                onCreateCampaign={() =>
                  router.push(`/campaigns/new?templateId=${t.id}&subject=${encodeURIComponent(t.subject ?? "")}`)
                }
              />
            ))}
          </div>
        )}
      </div>

      {showStarterDialog && (
        <StarterTemplatesDialog onSelect={handleStarterSelect} onClose={() => setShowStarterDialog(false)} />
      )}
    </>
  );
}

// ─── Template card ────────────────────────────────────────────────────────────

interface TemplateCardProps {
  template: TemplateItem;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onCreateCampaign: () => void;
}

function TemplateCard({ template, onEdit, onDuplicate, onDelete, onCreateCampaign }: TemplateCardProps) {
  return (
    <div
      className="bg-card group cursor-pointer overflow-hidden rounded-xl border transition-colors hover:border-violet-500"
      onClick={onEdit}
    >
      {/* Thumbnail */}
      <TemplateThumbnail html={template.html} />

      {/* Info */}
      <div className="p-3">
        <h3 className="truncate text-sm font-semibold">{template.name}</h3>
        {template.subject && <p className="text-muted-foreground mt-0.5 truncate text-xs">{template.subject}</p>}
        <div className="mt-2 flex items-center justify-between">
          <span className="text-muted-foreground text-xs">{new Date(template.updatedAt).toLocaleDateString()}</span>
          <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={e => {
                e.stopPropagation();
                onEdit();
              }}
              title="Edit"
              className="text-muted-foreground hover:text-foreground rounded p-1 transition-colors"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                onDuplicate();
              }}
              title="Duplicate"
              className="text-muted-foreground hover:text-foreground rounded p-1 transition-colors"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                onCreateCampaign();
              }}
              title="Create campaign from this template"
              className="text-muted-foreground hover:text-foreground rounded p-1 transition-colors"
            >
              <Megaphone className="h-3 w-3" />
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                onDelete();
              }}
              title="Delete"
              className="text-muted-foreground hover:text-destructive rounded p-1 transition-colors"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Thumbnail ────────────────────────────────────────────────────────────────

function TemplateThumbnail({ html }: { html?: string }) {
  if (!html) {
    return (
      <div className="bg-muted flex h-36 items-center justify-center">
        <Mail className="text-muted-foreground/30 h-8 w-8" />
      </div>
    );
  }

  const SCALE = 0.45;
  const PREVIEW_HEIGHT = 144; // h-36
  const IFRAME_W = 600;
  const IFRAME_H = Math.round(PREVIEW_HEIGHT / SCALE);

  return (
    <div className="relative h-36 overflow-hidden bg-white">
      <iframe
        srcDoc={html}
        sandbox=""
        title="Email preview"
        style={{
          width: IFRAME_W,
          height: IFRAME_H,
          border: "none",
          transform: `scale(${SCALE})`,
          transformOrigin: "top left",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
