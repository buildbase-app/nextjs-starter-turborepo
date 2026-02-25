'use client';

import { useState, useCallback } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { GripVertical, ChevronUp, ChevronDown, Copy, Trash2 } from 'lucide-react';

import type { EmailNode, TextProps, HeadingProps, ButtonProps, ImageProps, DividerProps, SpacerProps, SectionProps } from '@/types/email-editor';
import { useEmailEditorStore } from '@/store/email-editor/email-editor.store';
import { SectionRenderer as SectionLayout } from './layouts/SectionRenderer';
import { ColumnRenderer } from './layouts/ColumnRenderer';
import { ContainerRenderer } from './layouts/ContainerRenderer';

// ─── Drop zone between nodes ──────────────────────────────────────────────────

function DropZone({ parentId, index }: { parentId: string; index: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${parentId}#${index}` });
  return (
    <div
      ref={setNodeRef}
      style={{
        height: isOver ? 4 : 2,
        margin: '2px 0',
        borderRadius: 2,
        background: isOver ? '#6366F1' : 'transparent',
        transition: 'all 0.15s ease',
        transform: isOver ? 'scaleX(1)' : 'scaleX(0)',
        transformOrigin: '0 0',
      }}
    />
  );
}

// ─── Block toolbar (shown on hover) ──────────────────────────────────────────

interface BlockToolbarProps {
  nodeId: string;
  dragListeners: Record<string, unknown>;
}

function BlockToolbar({ nodeId, dragListeners }: BlockToolbarProps) {
  const { moveNodeRelative, duplicateNode, deleteNode } = useEmailEditorStore();

  return (
    <div
      style={{
        position: 'absolute',
        top: 4,
        right: 4,
        display: 'flex',
        gap: 2,
        background: '#1A1A24',
        border: '1px solid #334155',
        borderRadius: 8,
        padding: '2px 4px',
        zIndex: 20,
        boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button {...dragListeners} style={toolbarBtnStyle} title="Drag to reorder" aria-label="Drag">
        <GripVertical size={12} />
      </button>
      <button onClick={() => moveNodeRelative(nodeId, 'up')} style={toolbarBtnStyle} title="Move up">
        <ChevronUp size={12} />
      </button>
      <button onClick={() => moveNodeRelative(nodeId, 'down')} style={toolbarBtnStyle} title="Move down">
        <ChevronDown size={12} />
      </button>
      <button onClick={() => duplicateNode(nodeId)} style={toolbarBtnStyle} title="Duplicate">
        <Copy size={12} />
      </button>
      <button onClick={() => deleteNode(nodeId)} style={{ ...toolbarBtnStyle, color: '#EF4444' }} title="Delete">
        <Trash2 size={12} />
      </button>
    </div>
  );
}

const toolbarBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#94A3B8',
  cursor: 'pointer',
  padding: '2px 4px',
  borderRadius: 4,
  display: 'flex',
  alignItems: 'center',
};

// ─── Content block renderers ──────────────────────────────────────────────────

function TextBlock({ node }: { node: EmailNode }) {
  const p = node.props as Partial<TextProps>;
  return (
    <div
      style={{
        fontSize: p.fontSize ?? 14,
        fontFamily: p.fontFamily ?? 'Arial, sans-serif',
        color: p.color ?? '#374151',
        textAlign: p.textAlign ?? 'left',
        lineHeight: p.lineHeight ?? 1.6,
        padding: `${p.paddingTop ?? 8}px ${p.paddingRight ?? 0}px ${p.paddingBottom ?? 8}px ${p.paddingLeft ?? 0}px`,
      }}
      dangerouslySetInnerHTML={{ __html: p.content ?? '<p>Add your text here</p>' }}
    />
  );
}

function HeadingBlock({ node }: { node: EmailNode }) {
  const p = node.props as Partial<HeadingProps>;
  const Tag = `h${p.level ?? 2}` as 'h1' | 'h2' | 'h3' | 'h4';
  return (
    <Tag
      style={{
        fontSize: p.fontSize ?? 24,
        fontFamily: p.fontFamily ?? 'Arial, sans-serif',
        fontWeight: p.fontWeight ?? '700',
        color: p.color ?? '#111827',
        textAlign: p.textAlign ?? 'left',
        lineHeight: p.lineHeight ?? 1.2,
        margin: 0,
        padding: `${p.paddingTop ?? 16}px 0 ${p.paddingBottom ?? 8}px`,
      }}
    >
      {p.content ?? 'Heading'}
    </Tag>
  );
}

function ButtonBlock({ node }: { node: EmailNode }) {
  const p = node.props as Partial<ButtonProps>;
  return (
    <div style={{ textAlign: p.align ?? 'center' }}>
      <a
        href={p.href ?? '#'}
        style={{
          display: 'inline-block',
          background: p.backgroundColor ?? '#6366F1',
          color: p.textColor ?? '#ffffff',
          fontSize: p.fontSize ?? 14,
          fontWeight: p.fontWeight ?? '600',
          padding: `${p.paddingTop ?? 12}px ${p.paddingRight ?? 24}px ${p.paddingBottom ?? 12}px ${p.paddingLeft ?? 24}px`,
          borderRadius: p.borderRadius ?? 6,
          textDecoration: 'none',
          width: p.fullWidth ? '100%' : undefined,
          boxSizing: 'border-box',
        }}
      >
        {p.label ?? 'Click here'}
      </a>
    </div>
  );
}

function ImageBlock({ node }: { node: EmailNode }) {
  const p = node.props as Partial<ImageProps>;
  return (
    <div style={{ padding: `${p.paddingTop ?? 0}px ${p.paddingRight ?? 0}px ${p.paddingBottom ?? 0}px ${p.paddingLeft ?? 0}px` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={p.src ?? 'https://placehold.co/600x200'}
        alt={p.alt ?? ''}
        style={{
          width: typeof p.width === 'number' ? `${p.width}px` : (p.width ?? '100%'),
          height: p.height === 'auto' || !p.height ? 'auto' : `${p.height}px`,
          borderRadius: p.borderRadius ? `${p.borderRadius}px` : 0,
          display: 'block',
          maxWidth: '100%',
        }}
      />
    </div>
  );
}

function DividerBlock({ node }: { node: EmailNode }) {
  const p = node.props as Partial<DividerProps>;
  return (
    <hr
      style={{
        border: 'none',
        borderTop: `${p.thickness ?? 1}px ${p.style ?? 'solid'} ${p.color ?? '#e5e7eb'}`,
        width: p.width ?? '100%',
        margin: `${p.marginTop ?? 16}px auto ${p.marginBottom ?? 16}px`,
      }}
    />
  );
}

function SpacerBlock({ node }: { node: EmailNode }) {
  const p = node.props as Partial<SpacerProps>;
  return <div style={{ height: p.height ?? 32 }} aria-hidden="true" />;
}

function HtmlBlock({ node }: { node: EmailNode }) {
  const p = node.props as { content?: string; paddingTop?: number; paddingRight?: number; paddingBottom?: number; paddingLeft?: number };
  return (
    <div
      style={{ padding: `${p.paddingTop ?? 0}px ${p.paddingRight ?? 0}px ${p.paddingBottom ?? 0}px ${p.paddingLeft ?? 0}px` }}
      dangerouslySetInnerHTML={{ __html: p.content ?? '' }}
    />
  );
}

// ─── Section renderer (layout block with droppable columns) ──────────────────

function SectionRenderer({ node }: { node: EmailNode }) {
  const p = node.props as Partial<SectionProps>;
  const cols = p.columns ?? 1;

  return (
    <div
      style={{
        background: p.backgroundColor ?? '#ffffff',
        padding: `${p.paddingTop ?? 16}px ${p.paddingRight ?? 24}px ${p.paddingBottom ?? 16}px ${p.paddingLeft ?? 24}px`,
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gap: 8,
      }}
    >
      {/* Render existing children, or show droppable column placeholders */}
      {cols === 1 ? (
        <DroppableColumn parentId={node.id} children_={node.children} colIndex={0} />
      ) : (
        Array.from({ length: cols }).map((_, ci) => {
          const colNodes = node.children.filter((_, i) => i % cols === ci);
          return <DroppableColumn key={ci} parentId={node.id} children_={colNodes} colIndex={ci} />;
        })
      )}
    </div>
  );
}

function DroppableColumn({ parentId, children_, colIndex }: { parentId: string; children_: EmailNode[]; colIndex: number }) {
  const droppableId = `${parentId}:col${colIndex}`;
  const { setNodeRef, isOver } = useDroppable({ id: droppableId });
  const ids = children_.map((n) => n.id);

  return (
    <div
      ref={setNodeRef}
      style={{
        minHeight: 48,
        borderRadius: 6,
        border: isOver ? '2px dashed #6366F1' : '2px dashed transparent',
        transition: 'border-color 0.15s',
        background: isOver ? 'rgba(99,102,241,0.04)' : 'transparent',
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children_.length === 0 ? (
          <div style={{ padding: '16px 8px', textAlign: 'center', color: '#334155', fontSize: 11, pointerEvents: 'none' }}>
            Drop here
          </div>
        ) : (
          children_.map((child, i) => (
            <div key={child.id}>
              <DropZone parentId={droppableId} index={i} />
              <SortableNodeWrapper node={child} />
            </div>
          ))
        )}
        <DropZone parentId={droppableId} index={children_.length} />
      </SortableContext>
    </div>
  );
}

// ─── Sortable wrapper (adds drag handle to any node) ─────────────────────────

export function SortableNodeWrapper({ node }: { node: EmailNode }) {
  const [hovered, setHovered] = useState(false);
  const { selectedNodeId, selectNode } = useEmailEditorStore();
  const isSelected = selectedNodeId === node.id;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: node.id,
    data: { nodeId: node.id, nodeType: node.type },
  });

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      selectNode(node.id);
    },
    [node.id, selectNode],
  );

  return (
    <div
      ref={setNodeRef}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        opacity: isDragging ? 0.3 : 1,
        transform: CSS.Transform.toString(transform),
        transition,
        outline: isSelected ? '2px solid #6366F1' : hovered ? '2px dashed rgba(99,102,241,0.4)' : '2px solid transparent',
        borderRadius: 4,
        cursor: 'default',
      }}
      {...attributes}
    >
      {(hovered || isSelected) && (
        <BlockToolbar
          nodeId={node.id}
          dragListeners={listeners as Record<string, unknown>}
        />
      )}
      <EmailNodeRenderer node={node} />
    </div>
  );
}

// ─── Main node renderer dispatcher ───────────────────────────────────────────

export function EmailNodeRenderer({ node }: { node: EmailNode }) {
  switch (node.type) {
    // Layout blocks — use dedicated layout renderers
    case 'section':   return <SectionLayout node={node} />;
    case 'column':    return <ColumnRenderer node={node} />;
    case 'container': return <ContainerRenderer node={node} />;
    // Content blocks
    case 'text':      return <TextBlock node={node} />;
    case 'heading':   return <HeadingBlock node={node} />;
    case 'button':    return <ButtonBlock node={node} />;
    case 'image':     return <ImageBlock node={node} />;
    case 'divider':   return <DividerBlock node={node} />;
    case 'spacer':    return <SpacerBlock node={node} />;
    case 'html':      return <HtmlBlock node={node} />;
    default:          return null;
  }
}
