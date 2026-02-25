'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

import type { EmailNode, ColumnProps } from '@/types/email-editor';
import { SortableNodeWrapper } from '../EditorNodeRenderer';

interface DropZoneLineProps { parentId: string; index: number }

function DropZoneLine({ parentId, index }: DropZoneLineProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `${parentId}#${index}` });
  return (
    <div
      ref={setNodeRef}
      style={{
        height: 4,
        margin: '1px 0',
        borderRadius: 2,
        background: isOver ? '#6366F1' : 'transparent',
        transition: 'background 0.15s',
      }}
    />
  );
}

interface ColumnRendererProps {
  node: EmailNode;
  /** Width of this column as a CSS value, e.g. '50%' or '33.33%' */
  width?: string;
}

export function ColumnRenderer({ node, width }: ColumnRendererProps) {
  const p = (node.props ?? {}) as Partial<ColumnProps>;
  const ids = node.children.map((n) => n.id);
  const { setNodeRef, isOver } = useDroppable({ id: `${node.id}#${node.children.length}` });

  return (
    <div
      style={{
        width: width ?? '100%',
        backgroundColor: p.backgroundColor !== 'transparent' ? p.backgroundColor : undefined,
        paddingTop: p.paddingTop ?? 0,
        paddingRight: p.paddingRight ?? 8,
        paddingBottom: p.paddingBottom ?? 0,
        paddingLeft: p.paddingLeft ?? 8,
        verticalAlign: p.verticalAlign ?? 'top',
        display: 'inline-block',
        boxSizing: 'border-box',
        minHeight: 40,
        border: isOver ? '1px dashed #6366F180' : '1px dashed transparent',
        borderRadius: 4,
        transition: 'border-color 0.15s',
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {node.children.length === 0 ? (
          <div
            ref={setNodeRef}
            style={{
              minHeight: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#334155',
              fontSize: 11,
              borderRadius: 4,
              background: isOver ? 'rgba(99,102,241,0.06)' : 'transparent',
              padding: 8,
            }}
          >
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
