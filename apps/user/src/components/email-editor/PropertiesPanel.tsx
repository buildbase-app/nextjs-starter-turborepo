'use client';

import { Settings } from 'lucide-react';

import { useEmailEditorStore, useSelectedNode } from '@/store/email-editor/email-editor.store';
import type { RootProps } from '@/types/email-editor';

// ─── Email settings (no selection) ───────────────────────────────────────────

function EmailSettings() {
  const { nodes, updateRootProps } = useEmailEditorStore();
  const root = nodes.find((n) => n.id === 'root');
  const p = (root?.props ?? {}) as Partial<RootProps>;

  return (
    <div style={{ padding: '12px 16px' }}>
      <div style={{ marginBottom: 12 }}>
        <label style={labelStyle}>Subject line</label>
        <input
          value={p.subject ?? ''}
          onChange={(e) => updateRootProps({ subject: e.target.value })}
          placeholder="Your subject here…"
          style={inputStyle}
        />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={labelStyle}>Preview text</label>
        <input
          value={p.previewText ?? ''}
          onChange={(e) => updateRootProps({ previewText: e.target.value })}
          placeholder="Email preview text…"
          style={inputStyle}
        />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={labelStyle}>Background color</label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="color"
            value={p.backgroundColor ?? '#f9fafb'}
            onChange={(e) => updateRootProps({ backgroundColor: e.target.value })}
            style={{ width: 32, height: 32, padding: 2, borderRadius: 6, border: '1px solid #1E293B', cursor: 'pointer', background: 'none' }}
          />
          <input
            value={p.backgroundColor ?? '#f9fafb'}
            onChange={(e) => updateRootProps({ backgroundColor: e.target.value })}
            style={{ ...inputStyle, flex: 1 }}
          />
        </div>
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={labelStyle}>Content width (px)</label>
        <input
          type="number"
          value={p.contentWidth ?? 600}
          onChange={(e) => updateRootProps({ contentWidth: Number(e.target.value) })}
          min={320}
          max={800}
          style={inputStyle}
        />
      </div>
    </div>
  );
}

// ─── Block-selected placeholder ───────────────────────────────────────────────

function BlockProperties({ nodeId }: { nodeId: string }) {
  const node = useSelectedNode();
  if (!node) return null;

  return (
    <div style={{ padding: '12px 16px' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
        paddingBottom: 10,
        borderBottom: '1px solid #1E293B',
      }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#F8FAFC', textTransform: 'capitalize' }}>
          {node.type} block
        </span>
        <span style={{ fontSize: 11, color: '#334155', fontFamily: 'monospace' }}>{nodeId.slice(0, 8)}</span>
      </div>

      {/* Placeholder — full properties panel comes in Day 4-5 (#166) */}
      <div style={{
        background: '#1A1A24',
        border: '1px dashed #334155',
        borderRadius: 8,
        padding: 16,
        textAlign: 'center',
        color: '#475569',
        fontSize: 12,
      }}>
        <Settings size={20} style={{ margin: '0 auto 8px', display: 'block', color: '#334155' }} />
        Block properties coming in Day 4–5.<br />
        <span style={{ color: '#334155' }}>Select a block to see its settings.</span>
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
        background: '#111118',
        borderLeft: '1px solid #1E293B',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{
        padding: '12px 16px 10px',
        borderBottom: '1px solid #1E293B',
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: '#6366F1',
      }}>
        {selectedNodeId ? 'Block settings' : 'Email settings'}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {selectedNodeId ? (
          <BlockProperties nodeId={selectedNodeId} />
        ) : (
          <EmailSettings />
        )}
      </div>
    </aside>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: '#94A3B8',
  marginBottom: 4,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#0A0A0F',
  border: '1px solid #1E293B',
  borderRadius: 6,
  color: '#F8FAFC',
  fontSize: 13,
  padding: '6px 10px',
  outline: 'none',
  boxSizing: 'border-box',
};
