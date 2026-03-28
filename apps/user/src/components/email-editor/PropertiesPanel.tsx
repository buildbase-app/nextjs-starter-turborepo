"use client";

import { Trash2, Copy, ArrowUp, ArrowDown } from "lucide-react";
import { useCallback } from "react";

import { useEmailEditorStore, useSelectedNode } from "@/store/email-editor/email-editor.store";
import type { RootProps, EmailNode } from "@/types/email-editor";
import {
  TextProperties,
  HeadingProperties,
  ImageProperties,
  ButtonProperties,
  DividerProperties,
  SpacerProperties,
  SectionProperties,
  ColumnProperties,
  HtmlProperties,
} from "./properties";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { ColorField, NumberField, TextField, SectionTitle, inputStyle, labelStyle } from "./properties/shared";

// ─── Action bar — delete / duplicate / reorder ───────────────────────────────

function ActionBar({ nodeId }: { nodeId: string }) {
  const { deleteNode, duplicateNode, moveNodeRelative, nodes } = useEmailEditorStore();

  // Check if we can move up/down by finding index in parent
  const canMove = useCallback(
    (direction: "up" | "down") => {
      const findParent = (tree: EmailNode[], id: string): EmailNode | null => {
        for (const n of tree) {
          const idx = n.children.findIndex(c => c.id === id);
          if (idx !== -1) return n;
          const found = findParent(n.children, id);
          if (found) return found;
        }
        return null;
      };
      const parent = findParent(nodes, nodeId);
      if (!parent) return false;
      const idx = parent.children.findIndex(c => c.id === nodeId);
      if (direction === "up") return idx > 0;
      return idx < parent.children.length - 1;
    },
    [nodes, nodeId]
  );

  const btnStyle: React.CSSProperties = {
    background: "#1A1A24",
    border: "1px solid #1E293B",
    borderRadius: 6,
    color: "#94A3B8",
    cursor: "pointer",
    padding: "6px 8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.15s, color 0.15s",
  };

  return (
    <div
      style={{
        display: "flex",
        gap: 4,
        padding: "8px 16px",
        borderBottom: "1px solid #1E293B",
      }}
    >
      <button
        type="button"
        style={btnStyle}
        title="Move up"
        disabled={!canMove("up")}
        onClick={() => moveNodeRelative(nodeId, "up")}
      >
        <ArrowUp size={14} />
      </button>
      <button
        type="button"
        style={btnStyle}
        title="Move down"
        disabled={!canMove("down")}
        onClick={() => moveNodeRelative(nodeId, "down")}
      >
        <ArrowDown size={14} />
      </button>
      <div style={{ flex: 1 }} />
      <button type="button" style={btnStyle} title="Duplicate" onClick={() => duplicateNode(nodeId)}>
        <Copy size={14} />
      </button>
      <button type="button" style={{ ...btnStyle, color: "#ef4444" }} title="Delete" onClick={() => deleteNode(nodeId)}>
        <Trash2 size={14} />
      </button>
    </div>
  );
}

// ─── Email settings (no selection) ───────────────────────────────────────────

function EmailSettings() {
  const { nodes, updateRootProps } = useEmailEditorStore();
  const root = nodes.find(n => n.id === "root");
  const p = (root?.props ?? {}) as Partial<RootProps>;

  return (
    <div style={{ padding: "12px 16px" }}>
      <SectionTitle>Email</SectionTitle>
      <TextField
        label="Subject line"
        value={p.subject ?? ""}
        onChange={v => updateRootProps({ subject: v })}
        placeholder="Your subject here…"
      />
      <TextField
        label="Preview text"
        value={p.previewText ?? ""}
        onChange={v => updateRootProps({ previewText: v })}
        placeholder="Email preview text…"
      />

      <SectionTitle>Style</SectionTitle>
      <ColorField
        label="Background color"
        value={p.backgroundColor ?? "#f9fafb"}
        onChange={v => updateRootProps({ backgroundColor: v })}
      />
      <NumberField
        label="Content width"
        value={p.contentWidth ?? 600}
        onChange={v => updateRootProps({ contentWidth: v })}
        min={320}
        max={800}
        suffix="px"
      />
    </div>
  );
}

// ─── Block property router ───────────────────────────────────────────────────

function BlockProperties({ nodeId }: { nodeId: string }) {
  const node = useSelectedNode();
  const { updateNodeProps } = useEmailEditorStore();

  if (!node) return null;

  const onUpdate = (props: Record<string, unknown>) => {
    updateNodeProps(nodeId, props as Partial<EmailNode["props"]>);
  };

  return (
    <div>
      <ActionBar nodeId={nodeId} />

      {/* Block type label + ID */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px 4px",
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: "#F8FAFC", textTransform: "capitalize" }}>
          {node.type} block
        </span>
        <span style={{ fontSize: 10, color: "#334155", fontFamily: "monospace" }}>{nodeId.slice(0, 8)}</span>
      </div>

      {/* Per-block property editors */}
      <div style={{ padding: "0 16px 16px" }}>
        {node.type === "text" && <TextProperties node={node} onUpdate={onUpdate} />}
        {node.type === "heading" && <HeadingProperties node={node} onUpdate={onUpdate} />}
        {node.type === "image" && <ImageProperties node={node} onUpdate={onUpdate} />}
        {node.type === "button" && <ButtonProperties node={node} onUpdate={onUpdate} />}
        {node.type === "divider" && <DividerProperties node={node} onUpdate={onUpdate} />}
        {node.type === "spacer" && <SpacerProperties node={node} onUpdate={onUpdate} />}
        {node.type === "section" && <SectionProperties node={node} onUpdate={onUpdate} />}
        {node.type === "column" && <ColumnProperties node={node} onUpdate={onUpdate} />}
        {node.type === "html" && <HtmlProperties node={node} onUpdate={onUpdate} />}
      </div>
    </div>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function PropertiesPanel() {
  const { selectedNodeId } = useEmailEditorStore();

  return (
    <aside
      style={{
        width: 300,
        flexShrink: 0,
        background: "#111118",
        borderLeft: "1px solid #1E293B",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "12px 16px 10px",
          borderBottom: "1px solid #1E293B",
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#6366F1",
        }}
      >
        {selectedNodeId ? "Block settings" : "Email settings"}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {selectedNodeId ? <BlockProperties nodeId={selectedNodeId} /> : <EmailSettings />}
      </div>
    </aside>
  );
}
