"use client";

import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";

interface StarterTemplate {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  emoji: string;
  design: unknown;
}

interface StarterTemplatesDialogProps {
  onSelect: (design: unknown, name: string) => void;
  onClose: () => void;
}

export function StarterTemplatesDialog({ onSelect, onClose }: StarterTemplatesDialogProps) {
  const [starters, setStarters] = useState<StarterTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/email-templates/starters")
      .then(r => r.json())
      .then((json: { success: boolean; data: StarterTemplate[] }) => {
        if (json.success) setStarters(json.data);
      })
      .catch(() => {
        /* swallow */
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    /* Overlay */
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Dialog */}
      <div
        style={{
          background: "#111118",
          border: "1px solid #1E293B",
          borderRadius: 16,
          width: "min(860px, 95vw)",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 24px",
            borderBottom: "1px solid #1E293B",
            flexShrink: 0,
          }}
        >
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#F8FAFC", margin: 0 }}>Choose a starter template</h2>
            <p style={{ fontSize: 13, color: "#64748B", margin: "4px 0 0" }}>
              Pick one to start from or create a blank canvas
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "#64748B",
              cursor: "pointer",
              padding: 4,
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: 24, overflow: "auto" }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: 48, color: "#64748B" }}>
              <Loader2
                size={24}
                style={{ animation: "spin 1s linear infinite", margin: "0 auto 12px", display: "block" }}
              />
              Loading starters…
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: 12,
              }}
            >
              {starters.map(s => (
                <button
                  key={s.id}
                  onClick={() => onSelect(s.design, s.name)}
                  onMouseEnter={() => setHovered(s.id)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    background: hovered === s.id ? "#1A1A28" : "#0D0D15",
                    border: `1px solid ${hovered === s.id ? s.accentColor : "#1E293B"}`,
                    borderRadius: 12,
                    padding: 0,
                    cursor: "pointer",
                    textAlign: "left",
                    overflow: "hidden",
                    transition: "border-color 0.15s, background 0.15s",
                  }}
                >
                  {/* Color band */}
                  <div
                    style={{
                      height: 6,
                      background: s.accentColor,
                    }}
                  />
                  {/* Card body */}
                  <div style={{ padding: "14px 16px" }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>{s.emoji}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#F8FAFC", marginBottom: 4 }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: "#64748B", lineHeight: 1.4 }}>{s.description}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
