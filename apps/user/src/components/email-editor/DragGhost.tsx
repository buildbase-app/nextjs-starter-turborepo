'use client';

import { useEmailEditorStore } from '@/store/email-editor/email-editor.store';
import { findNode } from '@/store/email-editor/email-editor.store';

interface DragGhostProps {
  id: string;
}

/**
 * Semi-transparent drag ghost shown under the cursor during drag.
 * Renders a simplified version of the dragged block.
 */
export function DragGhost({ id }: DragGhostProps) {
  const { nodes } = useEmailEditorStore();

  // Palette item — show a simple label
  if (id.startsWith('palette:')) {
    const parts = id.split(':');
    const label = parts[2] ?? parts[1] ?? 'Block';
    return (
      <div style={{
        background: '#1A1A24',
        border: '1px solid #6366F1',
        borderRadius: 8,
        padding: '8px 14px',
        fontSize: 13,
        fontWeight: 500,
        color: '#F8FAFC',
        boxShadow: '0 4px 16px rgba(99,102,241,0.3)',
        opacity: 0.9,
        cursor: 'grabbing',
        whiteSpace: 'nowrap',
      }}>
        {label}
      </div>
    );
  }

  // Canvas node — show block type label
  const node = findNode(nodes, id);
  if (!node) return null;

  return (
    <div style={{
      background: '#1A1A24',
      border: '2px dashed #6366F1',
      borderRadius: 8,
      padding: '8px 14px',
      fontSize: 12,
      fontWeight: 500,
      color: '#94A3B8',
      opacity: 0.8,
      cursor: 'grabbing',
      textTransform: 'capitalize',
    }}>
      ⠿ {node.type}
    </div>
  );
}
