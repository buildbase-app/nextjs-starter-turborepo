'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

import type { EmailNode } from '@/types/email-editor';
import { SortableNodeWrapper } from '../EditorNodeRenderer';

interface DropZoneLineProps { parentId: string; index: number }
function DropZoneLine({ parentId, index }: DropZoneLineProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `${parentId}#${index}` });
  return (
    <div ref={setNodeRef} style={{
      height: 4, borderRadius: 2,
      background: isOver ? '#6366F1' : 'transparent',
      transition: 'background 0.15s',
    }} />
  );
}

interface ContainerProps {
  maxWidth?: number;
  backgroundColor?: string;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  align?: 'left' | 'center' | 'right';
}

/**
 * ContainerRenderer — constrains content to a max-width and centres it.
 * Useful for a centred card within a full-width section background.
 */
export function ContainerRenderer({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<ContainerProps>;
  const ids = node.children.map((n) => n.id);
  const { setNodeRef, isOver } = useDroppable({ id: `${node.id}#${node.children.length}` });

  const align = p.align ?? 'center';
  const marginH = align === 'center' ? '0 auto' : align === 'right' ? '0 0 0 auto' : '0 auto 0 0';

  return (
    <div style={{
      maxWidth: p.maxWidth ? `${p.maxWidth}px` : '560px',
      margin: marginH,
      backgroundColor: p.backgroundColor,
      paddingTop: p.paddingTop ?? 16,
      paddingRight: p.paddingRight ?? 24,
      paddingBottom: p.paddingBottom ?? 16,
      paddingLeft: p.paddingLeft ?? 24,
      boxSizing: 'border-box',
      border: isOver ? '1px dashed #6366F180' : '1px dashed transparent',
      borderRadius: 4,
      transition: 'border-color 0.15s',
    }}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {node.children.length === 0 ? (
          <div ref={setNodeRef} style={{
            minHeight: 40, display: 'flex', alignItems: 'center',
            justifyContent: 'center', color: '#334155', fontSize: 11,
            background: isOver ? 'rgba(99,102,241,0.06)' : 'transparent',
            borderRadius: 4, padding: 8,
          }}>
            Drop here
          </div>
        ) : (
          node.children.map((child, i) => (
            <div key={child.id}>
              <DropZoneLine parentId={node.id} index={i} />
              <SortableNodeWrapper node={child} />
            </div>
          ))
        )}
        {node.children.length > 0 && (
          <DropZoneLine parentId={node.id} index={node.children.length} />
        )}
      </SortableContext>
    </div>
  );
}
