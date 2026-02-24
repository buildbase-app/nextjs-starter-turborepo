'use client';

import { useDroppable } from '@dnd-kit/core';

import type { EmailNode, SectionProps } from '@/types/email-editor';
import { ColumnRenderer } from './ColumnRenderer';

/**
 * SectionRenderer — full-width row container.
 *
 * A Section's children are Column nodes. If the section has no column
 * children yet, it falls back to a single droppable zone. Column nodes
 * are rendered using ColumnRenderer which handles their own drop targets.
 *
 * Column ratio is computed from section.props.columnRatio:
 *   '1:1'   → ['50%',   '50%']
 *   '1:2'   → ['33.33%','66.67%']
 *   '2:1'   → ['66.67%','33.33%']
 *   '1:1:1' → ['33.33%','33.33%','33.33%']
 *   default → equal split
 */

function parseColumnWidths(ratio: string | undefined, cols: number): string[] {
  if (!ratio) {
    const pct = `${(100 / cols).toFixed(2)}%`;
    return Array(cols).fill(pct);
  }
  const parts = ratio.split(':').map(Number);
  const total = parts.reduce((a, b) => a + b, 0);
  return parts.map((p) => `${((p / total) * 100).toFixed(2)}%`);
}

interface SectionRendererProps { node: EmailNode }

export function SectionRenderer({ node }: SectionRendererProps) {
  const p = (node.props ?? {}) as Partial<SectionProps>;
  const cols = p.columns ?? 1;
  const widths = parseColumnWidths(p.columnRatio, cols);

  // Filter for column children; ignore any non-column content (shouldn't happen but safe)
  const columnChildren = node.children.filter((c) => c.type === 'column');
  // Content children directly in section (legacy / single-column without explicit column nodes)
  const contentChildren = node.children.filter((c) => c.type !== 'column');

  const { setNodeRef: emptyRef, isOver: emptyIsOver } = useDroppable({
    id: `${node.id}#0`,
  });

  const sectionStyle: React.CSSProperties = {
    backgroundColor: p.backgroundColor ?? '#ffffff',
    paddingTop: p.paddingTop ?? 16,
    paddingRight: p.paddingRight ?? 24,
    paddingBottom: p.paddingBottom ?? 16,
    paddingLeft: p.paddingLeft ?? 24,
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
  };

  // If the section has explicit column children, render them in the defined ratio
  if (columnChildren.length > 0) {
    return (
      <table style={{ ...sectionStyle, borderCollapse: 'collapse', width: '100%' }}>
        <tbody>
          <tr>
            {columnChildren.map((col, i) => (
              <td
                key={col.id}
                style={{ width: widths[i] ?? 'auto', verticalAlign: 'top', padding: 0 }}
              >
                <ColumnRenderer node={col} width="100%" />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    );
  }

  // Single-column with direct content children (or empty)
  if (contentChildren.length > 0) {
    return (
      <div style={sectionStyle}>
        {contentChildren.map((child) => {
          // Rendered by parent SortableNodeWrapper — just return a placeholder marker
          // (actual rendering happens via SortableNodeWrapper tree)
          return <div key={child.id} data-node-id={child.id} />;
        })}
      </div>
    );
  }

  // Empty section — droppable landing zone
  return (
    <div
      ref={emptyRef}
      style={{
        ...sectionStyle,
        minHeight: 48,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: emptyIsOver ? '2px dashed #6366F1' : '2px dashed #1E293B',
        borderRadius: 4,
        color: '#334155',
        fontSize: 12,
        transition: 'border-color 0.15s',
        background: emptyIsOver ? 'rgba(99,102,241,0.04)' : 'transparent',
      }}
    >
      Drop a block here
    </div>
  );
}
