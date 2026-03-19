"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Mail, Trash2, Copy, Pencil, Loader2 } from "lucide-react";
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

  /** Create a blank template and navigate to editor */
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

  /** Called when user picks a starter template from the dialog */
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
        body: JSON.stringify({
          name: `${t.name} (copy)`,
          subject: t.subject,
          design: full.data.design,
        }),
      });
      const json = await res.json();
      if (json.success) {
        void fetchTemplates();
      }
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
      <div style={{ padding: 64, textAlign: "center", color: "#94A3B8" }}>
        <Loader2 size={24} style={{ animation: "spin 1s linear infinite", margin: "0 auto 12px", display: "block" }} />
        Loading templates…
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 32, textAlign: "center", color: "#ef4444" }}>
        <p>{error}</p>
        <button onClick={fetchTemplates} style={retryBtnStyle}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <div style={{ padding: 32, maxWidth: 1000, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: "#F8FAFC" }}>Email Templates</h1>
            <p style={{ fontSize: 14, color: "#94A3B8", marginTop: 4 }}>
              {templates.length} template{templates.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button onClick={() => setShowStarterDialog(true)} style={createBtnStyle}>
            <Plus size={16} /> New template
          </button>
        </div>

        {templates.length === 0 ? (
          /* Empty state */
          <div
            style={{
              border: "2px dashed #1E293B",
              borderRadius: 12,
              padding: 64,
              textAlign: "center",
              color: "#475569",
            }}
          >
            <Mail size={36} style={{ margin: "0 auto 12px", display: "block", color: "#334155" }} />
            <p style={{ fontSize: 15, fontWeight: 500, color: "#94A3B8", margin: "0 0 8px" }}>No templates yet</p>
            <p style={{ fontSize: 13, margin: "0 0 20px" }}>Create your first email template to get started</p>
            <button onClick={() => setShowStarterDialog(true)} style={secondaryBtnStyle}>
              <Plus size={14} /> Create template
            </button>
          </div>
        ) : (
          /* Template grid */
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {templates.map(t => (
              <div
                key={t.id}
                style={{
                  background: "#111118",
                  border: "1px solid #1E293B",
                  borderRadius: 12,
                  overflow: "hidden",
                  transition: "border-color 0.15s",
                  cursor: "pointer",
                }}
                onClick={() => router.push(`/email-templates/${t.id}`)}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "#6366F1")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "#1E293B")}
              >
                {/* Thumbnail preview */}
                <TemplateThumbnail html={t.html} />

                <div style={{ padding: "12px 16px" }}>
                  <h3
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: "#F8FAFC",
                      margin: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t.name}
                  </h3>
                  {t.subject && (
                    <p
                      style={{
                        fontSize: 12,
                        color: "#64748B",
                        margin: "4px 0 0",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {t.subject}
                    </p>
                  )}
                  <div
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}
                  >
                    <span style={{ fontSize: 11, color: "#475569" }}>{new Date(t.updatedAt).toLocaleDateString()}</span>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          router.push(`/email-templates/${t.id}`);
                        }}
                        title="Edit"
                        style={actionBtnStyle}
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          void handleDuplicate(t);
                        }}
                        title="Duplicate"
                        style={actionBtnStyle}
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          void handleDelete(t.id);
                        }}
                        title="Delete"
                        style={{ ...actionBtnStyle, color: "#ef4444" }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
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

/** Renders a scaled-down live preview iframe for a template. */
function TemplateThumbnail({ html }: { html?: string }) {
  if (!html) {
    return (
      <div
        style={{
          height: 160,
          background: "#0A0A0F",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Mail size={28} style={{ color: "#1E293B" }} />
      </div>
    );
  }

  // Scale a 600px-wide email down to fit the ~280px card width
  const SCALE = 0.45;
  const PREVIEW_HEIGHT = 160;
  const IFRAME_W = 600;
  const IFRAME_H = Math.round(PREVIEW_HEIGHT / SCALE);

  return (
    <div
      style={{
        height: PREVIEW_HEIGHT,
        overflow: "hidden",
        background: "#fff",
        position: "relative",
        pointerEvents: "none",
      }}
    >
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

const createBtnStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  background: "#6366F1",
  color: "#fff",
  padding: "10px 18px",
  borderRadius: 8,
  fontSize: 13,
  fontWeight: 600,
  border: "none",
  cursor: "pointer",
};

const secondaryBtnStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  background: "#1A1A24",
  color: "#94A3B8",
  padding: "8px 16px",
  borderRadius: 8,
  fontSize: 13,
  border: "1px solid #1E293B",
  cursor: "pointer",
};

const actionBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "#64748B",
  padding: 4,
  borderRadius: 4,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
};

const retryBtnStyle: React.CSSProperties = {
  background: "#6366F1",
  color: "#fff",
  border: "none",
  padding: "8px 16px",
  borderRadius: 8,
  cursor: "pointer",
  marginTop: 12,
};
