"use client";

import { useState, useMemo } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Search, Rows3, Type, Image, MousePointerClick, Minus, Space, Code, Columns2, Layout, Box } from "lucide-react";

import type { EmailNodeType } from "@/types/email-editor";
import {
  DEFAULT_TEXT_PROPS,
  DEFAULT_HEADING_PROPS,
  DEFAULT_BUTTON_PROPS,
  DEFAULT_IMAGE_PROPS,
  DEFAULT_DIVIDER_PROPS,
  DEFAULT_SPACER_PROPS,
  DEFAULT_SECTION_PROPS,
} from "@/types/email-editor";

// ─── Block catalogue ──────────────────────────────────────────────────────────

interface PaletteBlock {
  type: EmailNodeType;
  label: string;
  description: string;
  icon: React.ElementType;
  defaultProps: Record<string, unknown>;
  /** For section blocks: how many columns to auto-create */
  columns?: number;
  /** For section blocks: column width ratio string e.g. '1:2' */
  columnRatio?: string;
}

const BLOCK_CATALOGUE: { category: string; blocks: PaletteBlock[] }[] = [
  {
    category: "Layout",
    blocks: [
      {
        type: "section",
        label: "Section",
        description: "1-column row",
        icon: Rows3,
        defaultProps: { ...DEFAULT_SECTION_PROPS },
        columns: 1,
      },
      {
        type: "section",
        label: "2 Columns",
        description: "Equal split",
        icon: Columns2,
        defaultProps: { ...DEFAULT_SECTION_PROPS, columns: 2 },
        columns: 2,
        columnRatio: "1:1",
      },
      {
        type: "section",
        label: "1:2 Columns",
        description: "Narrow + wide",
        icon: Columns2,
        defaultProps: { ...DEFAULT_SECTION_PROPS, columns: 2 },
        columns: 2,
        columnRatio: "1:2",
      },
      {
        type: "section",
        label: "2:1 Columns",
        description: "Wide + narrow",
        icon: Columns2,
        defaultProps: { ...DEFAULT_SECTION_PROPS, columns: 2 },
        columns: 2,
        columnRatio: "2:1",
      },
      {
        type: "section",
        label: "3 Columns",
        description: "Three equal cols",
        icon: Layout,
        defaultProps: { ...DEFAULT_SECTION_PROPS, columns: 3 },
        columns: 3,
        columnRatio: "1:1:1",
      },
      {
        type: "container",
        label: "Container",
        description: "Constrained width",
        icon: Box,
        defaultProps: {
          nodeType: "container",
          maxWidth: 560,
          paddingTop: 16,
          paddingRight: 24,
          paddingBottom: 16,
          paddingLeft: 24,
          align: "center",
        },
      },
    ],
  },
  {
    category: "Content",
    blocks: [
      { type: "text", label: "Text", description: "Paragraph", icon: Type, defaultProps: { ...DEFAULT_TEXT_PROPS } },
      {
        type: "heading",
        label: "Heading",
        description: "H1–H4 title",
        icon: Type,
        defaultProps: { ...DEFAULT_HEADING_PROPS },
      },
      {
        type: "button",
        label: "Button",
        description: "Call to action",
        icon: MousePointerClick,
        defaultProps: { ...DEFAULT_BUTTON_PROPS },
      },
      {
        type: "image",
        label: "Image",
        description: "Responsive image",
        icon: Image,
        defaultProps: { ...DEFAULT_IMAGE_PROPS },
      },
      {
        type: "divider",
        label: "Divider",
        description: "Horizontal rule",
        icon: Minus,
        defaultProps: { ...DEFAULT_DIVIDER_PROPS },
      },
      {
        type: "spacer",
        label: "Spacer",
        description: "Vertical gap",
        icon: Space,
        defaultProps: { ...DEFAULT_SPACER_PROPS },
      },
      {
        type: "html",
        label: "HTML",
        description: "Raw HTML block",
        icon: Code,
        defaultProps: {
          nodeType: "html",
          content: "",
          paddingTop: 0,
          paddingRight: 0,
          paddingBottom: 0,
          paddingLeft: 0,
        },
      },
    ],
  },
];

// ─── Draggable palette item ───────────────────────────────────────────────────

interface DraggablePaletteItemProps {
  block: PaletteBlock;
}

function DraggablePaletteItem({ block }: DraggablePaletteItemProps) {
  const Icon = block.icon;
  const id = `palette:${block.type}:${block.label}`;

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id,
    data: {
      isPaletteItem: true,
      blockType: block.type,
      defaultProps: block.defaultProps,
      columns: block.columns,
      columnRatio: block.columnRatio,
    },
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 12px",
        borderRadius: 8,
        cursor: isDragging ? "grabbing" : "grab",
        opacity: isDragging ? 0.5 : 1,
        background: isDragging ? "#1A1A24" : "transparent",
        transform: CSS.Translate.toString(transform),
        userSelect: "none",
        transition: "background 0.15s",
      }}
      onMouseEnter={e => {
        if (!isDragging) (e.currentTarget as HTMLDivElement).style.background = "#1A1A24";
      }}
      onMouseLeave={e => {
        if (!isDragging) (e.currentTarget as HTMLDivElement).style.background = "transparent";
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: "rgba(99,102,241,0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={16} color="#6366F1" strokeWidth={1.5} />
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: "#F8FAFC" }}>{block.label}</div>
        <div style={{ fontSize: 11, color: "#475569" }}>{block.description}</div>
      </div>
    </div>
  );
}

// ─── Block Panel ──────────────────────────────────────────────────────────────

export function BlockPanel() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return BLOCK_CATALOGUE;
    const q = query.toLowerCase();
    return BLOCK_CATALOGUE.map(cat => ({
      ...cat,
      blocks: cat.blocks.filter(b => b.label.toLowerCase().includes(q) || b.description.toLowerCase().includes(q)),
    })).filter(cat => cat.blocks.length > 0);
  }, [query]);

  return (
    <aside
      style={{
        background: "#111118",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        height: "100%",
      }}
    >
      {/* Header */}
      <div style={{ padding: "12px 12px 8px", borderBottom: "1px solid #1E293B" }}>
        {/* Search */}
        <div style={{ position: "relative" }}>
          <Search
            size={13}
            style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "#475569" }}
          />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search blocks…"
            style={{
              width: "100%",
              background: "#0A0A0F",
              border: "1px solid #1E293B",
              borderRadius: 8,
              color: "#F8FAFC",
              fontSize: 12,
              padding: "6px 8px 6px 28px",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
      </div>

      {/* Block list */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
        {filtered.length === 0 ? (
          <div style={{ padding: "24px 16px", textAlign: "center", color: "#475569", fontSize: 12 }}>
            No blocks match &ldquo;{query}&rdquo;
          </div>
        ) : (
          filtered.map(cat => (
            <div key={cat.category}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "#334155",
                  padding: "8px 12px 4px",
                }}
              >
                {cat.category}
              </div>
              {cat.blocks.map(block => (
                <DraggablePaletteItem key={`${block.type}:${block.label}`} block={block} />
              ))}
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
