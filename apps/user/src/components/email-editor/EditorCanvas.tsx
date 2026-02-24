'use client';

import { useCallback } from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';

import { useEmailEditorStore, useRootNode } from '@/store/email-editor/email-editor.store';
import { SortableNodeWrapper } from './EditorNodeRenderer';

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyCanvas() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: 12,
        color: '#475569',
        border: '2px dashed #1E293B',
        borderRadius: 8,
        padding: 48,
        textAlign: 'center',
        animation: 'pulse 3s ease-in-out infinite',
      }}
    >
      <span style={{ fontSize: 36 }}>📧</span>
      <p style={{ fontSize: 15, fontWeight: 500, color: '#94A3B8', margin: 0 }}>Your email is empty</p>
      <p style={{ fontSize: 13, color: '#475569', margin: 0 }}>
        Drag a block from the left panel to get started
      </p>
    </div>
  );
}

// ─── Canvas root drop target ──────────────────────────────────────────────────

function CanvasDropRoot({ children, isEmpty }: { children: React.ReactNode; isEmpty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'root' });

  return (
    <div
      ref={setNodeRef}
      style={{
        minHeight: '100%',
        outline: isOver ? '2px dashed #6366F150' : 'none',
        borderRadius: 4,
        transition: 'outline 0.15s',
        background: isEmpty && isOver ? 'rgba(99,102,241,0.04)' : 'transparent',
      }}
    >
      {children}
    </div>
  );
}

// ─── Main canvas ──────────────────────────────────────────────────────────────

export function EditorCanvas() {
  const { previewMode, selectNode, nodes } = useEmailEditorStore();
  const rootNode = useRootNode();

  const canvasWidth = previewMode === 'mobile' ? 375 : 600;
  const topChildren = rootNode?.children ?? [];
  const isEmpty = topChildren.length === 0;
  const sortableIds = topChildren.map((n) => n.id);

  const handleBackdropClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  return (
    <main
      onClick={handleBackdropClick}
      style={{
        flex: 1,
        background: '#0D0D0D',
        overflow: 'auto',
        display: 'flex',
        justifyContent: 'center',
        padding: '48px 24px',
      }}
    >
      {/* Email canvas */}
      <div
        style={{
          width: canvasWidth,
          minHeight: 400,
          background: '#ffffff',
          boxShadow: '0 8px 48px rgba(0,0,0,0.5)',
          borderRadius: 2,
          transition: 'width 0.3s ease',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
          <CanvasDropRoot isEmpty={isEmpty}>
            {isEmpty ? (
              <EmptyCanvas />
            ) : (
              topChildren.map((node) => (
                <SortableNodeWrapper key={node.id} node={node} />
              ))
            )}
          </CanvasDropRoot>
        </SortableContext>
      </div>

      {/* Preview mode label */}
      <div
        style={{
          position: 'fixed',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#1A1A24',
          border: '1px solid #1E293B',
          borderRadius: 20,
          padding: '4px 12px',
          fontSize: 11,
          color: '#6366F1',
          fontWeight: 600,
          letterSpacing: '0.06em',
          pointerEvents: 'none',
        }}
      >
        {previewMode === 'mobile' ? `📱 Mobile — ${canvasWidth}px` : `🖥 Desktop — ${canvasWidth}px`}
      </div>

      {/* Keyframe for empty state pulse */}
      <style>{`
        @keyframes pulse {
          0%, 100% { border-color: #1E293B; }
          50% { border-color: rgba(99,102,241,0.3); }
        }
      `}</style>
    </main>
  );
}
