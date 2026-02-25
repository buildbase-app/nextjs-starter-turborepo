/**
 * EmailEditor — root layout component.
 *
 * 3-panel layout per Designer spec (Day 1):
 *   [Toolbar 56px fixed top]
 *   [Block Panel 260px] [Canvas flex-1] [Properties Panel 300px]
 *
 * Sprint: Phase 1, Day 1-2 (#163)
 */

'use client';

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useCallback } from 'react';
import { nanoid } from 'nanoid';

import { useEmailEditorStore } from '@/store/email-editor/email-editor.store';
import type { SectionProps } from '@/types/email-editor';
import type { EmailNodeType } from '@/types/email-editor';
import { EditorToolbar } from './EditorToolbar';
import { BlockPanel } from './BlockPanel';
import { EditorCanvas } from './EditorCanvas';
import { PropertiesPanel } from './PropertiesPanel';
import { DragGhost } from './DragGhost';

interface EmailEditorProps {
  templateId?: string;
  templateName?: string;
  initialNodes?: string; // JSON
}

export function EmailEditor({
  templateId,
  templateName,
  initialNodes,
}: EmailEditorProps) {
  const {
    draggingNodeId,
    setDraggingNodeId,
    insertNodeAt,
    insertSectionWithColumns,
    moveNode,
    nodes,
  } = useEmailEditorStore();

  // ── dnd-kit sensors ──────────────────────────────────────────────────────

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 }, // 4px before drag starts
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // ── Drag handlers ─────────────────────────────────────────────────────────

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      setDraggingNodeId(String(event.active.id));
    },
    [setDraggingNodeId],
  );

  const handleDragOver = useCallback((_event: DragOverEvent) => {
    // Future: highlight drop zones
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setDraggingNodeId(null);

      if (!over) return;

      const activeId = String(active.id);
      const overId = String(over.id);

      // Check if dragging from the block palette (new node)
      const isPaletteItem = active.data.current?.isPaletteItem === true;

      if (isPaletteItem) {
        const blockType = active.data.current?.blockType as EmailNodeType;
        const defaultProps = active.data.current?.defaultProps ?? {};
        const columns = active.data.current?.columns as number | undefined;
        const columnRatio = active.data.current?.columnRatio as string | undefined;

        const [parentId, idxStr] = overId.includes('#')
          ? overId.split('#')
          : ['root', String(nodes[0]?.children.length ?? 0)];
        const idx = Number(idxStr ?? 0);

        // Sections with columns get pre-built column children
        if (blockType === 'section' && columns && columns > 1) {
          insertSectionWithColumns(columns, parentId!, idx, columnRatio);
        } else {
          insertNodeAt(blockType, parentId!, idx, defaultProps);
        }
      } else {
        // Reorder existing node
        if (activeId === overId) return;

        if (overId.includes('#')) {
          const [parentId, idxStr] = overId.split('#');
          moveNode(activeId, parentId!, Number(idxStr));
        }
      }
    },
    [setDraggingNodeId, insertNodeAt, moveNode, nodes],
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div
        className="flex h-screen flex-col overflow-hidden"
        style={{ background: '#0A0A0F', color: '#F8FAFC', minWidth: 1200 }}
      >
        {/* Toolbar */}
        <EditorToolbar
          templateId={templateId}
          templateName={templateName}
        />

        {/* 3-panel body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left — Block Palette */}
          <BlockPanel />

          {/* Center — Canvas */}
          <EditorCanvas />

          {/* Right — Properties */}
          <PropertiesPanel />
        </div>
      </div>

      {/* Drag overlay — ghost that follows the cursor */}
      <DragOverlay dropAnimation={null}>
        {draggingNodeId ? <DragGhost id={draggingNodeId} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
