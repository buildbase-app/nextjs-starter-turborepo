/**
 * EmailEditor — root layout component.
 *
 * 3-panel layout per Designer spec (Day 1):
 *   [Toolbar 56px fixed top]
 *   [Block Panel 260px] [Canvas flex-1] [Properties Panel 300px]
 *
 * Sprint: Phase 1, Day 1-2 (#163)
 */

"use client";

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
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useState } from "react";
import { Blocks, Braces } from "lucide-react";
import { nanoid } from "nanoid";

import { useEmailEditorStore } from "@/store/email-editor/email-editor.store";
import type { SectionProps } from "@/types/email-editor";
import type { EmailNodeType } from "@/types/email-editor";
import { EditorToolbar } from "./EditorToolbar";
import { BlockPanel } from "./BlockPanel";
import { EditorCanvas } from "./EditorCanvas";
import { PropertiesPanel } from "./PropertiesPanel";
import { VariablesPanel } from "./VariablesPanel";
import { DragGhost } from "./DragGhost";

interface EmailEditorProps {
  templateId?: string;
  templateName?: string;
  initialNodes?: string; // JSON
}

type LeftPanelTab = "blocks" | "variables";

export function EmailEditor({ templateId, templateName, initialNodes }: EmailEditorProps) {
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("blocks");
  const [sampleValues, setSampleValues] = useState<Record<string, string>>({});
  const { draggingNodeId, setDraggingNodeId, insertNodeAt, insertSectionWithColumns, moveNode, nodes } =
    useEmailEditorStore();

  // ── dnd-kit sensors ──────────────────────────────────────────────────────

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 }, // 4px before drag starts
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // ── Drag handlers ─────────────────────────────────────────────────────────

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      setDraggingNodeId(String(event.active.id));
    },
    [setDraggingNodeId]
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

        const [parentId, idxStr] = overId.includes("#")
          ? overId.split("#")
          : ["root", String(nodes[0]?.children.length ?? 0)];
        const idx = Number(idxStr ?? 0);

        // Sections with columns get pre-built column children
        if (blockType === "section" && columns && columns > 1) {
          insertSectionWithColumns(columns, parentId!, idx, columnRatio);
        } else {
          insertNodeAt(blockType, parentId!, idx, defaultProps);
        }
      } else {
        // Reorder existing node
        if (activeId === overId) return;

        if (overId.includes("#")) {
          const [parentId, idxStr] = overId.split("#");
          moveNode(activeId, parentId!, Number(idxStr));
        }
      }
    },
    [setDraggingNodeId, insertNodeAt, moveNode, nodes]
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
        style={{ background: "#0A0A0F", color: "#F8FAFC", minWidth: 1200 }}
      >
        {/* Toolbar */}
        <EditorToolbar templateId={templateId} templateName={templateName} />

        {/* 3-panel body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left — Block Palette / Variables */}
          <div className="flex w-[260px] flex-shrink-0 flex-col border-r border-slate-800/60">
            {/* Tabs */}
            <div className="flex border-b border-slate-800/60">
              <button
                type="button"
                onClick={() => setLeftTab("blocks")}
                className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors ${
                  leftTab === "blocks"
                    ? "border-b-2 border-violet-500 text-violet-400"
                    : "text-slate-500 hover:text-slate-400"
                }`}
              >
                <Blocks className="size-3.5" />
                Blocks
              </button>
              <button
                type="button"
                onClick={() => setLeftTab("variables")}
                className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors ${
                  leftTab === "variables"
                    ? "border-b-2 border-violet-500 text-violet-400"
                    : "text-slate-500 hover:text-slate-400"
                }`}
              >
                <Braces className="size-3.5" />
                Variables
              </button>
            </div>
            {/* Tab content */}
            <div className="flex-1 overflow-y-auto">
              {leftTab === "blocks" ? (
                <BlockPanel />
              ) : (
                <VariablesPanel sampleValues={sampleValues} onSampleValuesChange={setSampleValues} />
              )}
            </div>
          </div>

          {/* Center — Canvas */}
          <EditorCanvas />

          {/* Right — Properties */}
          <PropertiesPanel />
        </div>
      </div>

      {/* Drag overlay — ghost that follows the cursor */}
      <DragOverlay dropAnimation={null}>{draggingNodeId ? <DragGhost id={draggingNodeId} /> : null}</DragOverlay>
    </DndContext>
  );
}
