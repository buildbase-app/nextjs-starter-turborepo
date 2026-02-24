/**
 * Email Editor Zustand Store
 *
 * Manages the full editor state: EmailNode tree, selection,
 * undo/redo history, dirty flag, and drag state.
 *
 * Uses immer for immutable updates on complex tree mutations.
 *
 * Sprint: Phase 1, Day 1-2 (#163)
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { nanoid } from 'nanoid';
import type {
  EmailNode,
  EmailNodeType,
  EmailEditorState,
  RootProps,
} from '@/types/email-editor';
import { DEFAULT_ROOT_PROPS } from '@/types/email-editor';

// ─── History helpers ──────────────────────────────────────────────────────────

const MAX_HISTORY = 50;

function snapshot(nodes: EmailNode[]): EmailNode[] {
  return JSON.parse(JSON.stringify(nodes));
}

// ─── Tree mutation helpers ────────────────────────────────────────────────────

/** Find a node by id anywhere in the tree */
export function findNode(nodes: EmailNode[], id: string): EmailNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children, id);
    if (found) return found;
  }
  return null;
}

/** Find parent of a node by child id */
export function findParent(
  nodes: EmailNode[],
  childId: string,
): EmailNode | null {
  for (const node of nodes) {
    if (node.children.some((c) => c.id === childId)) return node;
    const found = findParent(node.children, childId);
    if (found) return found;
  }
  return null;
}

/** Remove a node by id (returns mutated copy) */
function removeNode(nodes: EmailNode[], id: string): boolean {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i]!.id === id) {
      nodes.splice(i, 1);
      return true;
    }
    if (removeNode(nodes[i]!.children, id)) return true;
  }
  return false;
}

/** Insert a node at a specific index within a parent's children */
function insertAt(nodes: EmailNode[], parentId: string, node: EmailNode, index: number): boolean {
  for (const n of nodes) {
    if (n.id === parentId) {
      n.children.splice(index, 0, node);
      return true;
    }
    if (insertAt(n.children, parentId, node, index)) return true;
  }
  return false;
}

// ─── Store actions type ───────────────────────────────────────────────────────

interface EmailEditorActions {
  /** Initialise the store with an existing template (from DB) */
  init: (templateId: string, name: string, nodes: EmailNode[]) => void;

  /** Select a node by id (null = deselect / email settings) */
  selectNode: (id: string | null) => void;

  /** Insert a new node of the given type at the end of a parent's children */
  insertNode: (type: EmailNodeType, parentId: string, defaultProps?: Partial<EmailNode['props']>) => EmailNode;

  /** Insert a new node at a specific index within a parent */
  insertNodeAt: (type: EmailNodeType, parentId: string, index: number, defaultProps?: Partial<EmailNode['props']>) => EmailNode;

  /** Move a node from its current parent to a new parent at a given index */
  moveNode: (nodeId: string, toParentId: string, toIndex: number) => void;

  /** Move a node up/down within its current parent */
  moveNodeRelative: (nodeId: string, direction: 'up' | 'down') => void;

  /** Update props of a specific node (partial merge) */
  updateNodeProps: (id: string, props: Partial<EmailNode['props']>) => void;

  /** Delete a node and all its children */
  deleteNode: (id: string) => void;

  /** Duplicate a node (deep clone with new ids) */
  duplicateNode: (id: string) => void;

  /** Update root email settings */
  updateRootProps: (props: Partial<RootProps>) => void;

  /** Undo the last action */
  undo: () => void;

  /** Redo the last undone action */
  redo: () => void;

  /** Set the template name */
  setTemplateName: (name: string) => void;

  /** Set preview mode */
  setPreviewMode: (mode: 'desktop' | 'mobile') => void;

  /** Set dragging node id */
  setDraggingNodeId: (id: string | null) => void;

  /** Mark as saved (clears isDirty, isSaving) */
  markSaved: () => void;

  /** Set isSaving */
  setIsSaving: (saving: boolean) => void;

  /** Replace the entire node tree (used after server sync) */
  setNodes: (nodes: EmailNode[]) => void;

  /**
   * Insert a section with the correct number of pre-built column children.
   * Use this instead of insertNode for layout/section blocks.
   */
  insertSectionWithColumns: (
    columns: number,
    parentId: string,
    index: number,
    ratio?: string,
  ) => void;
}

// ─── Initial state ────────────────────────────────────────────────────────────

function makeRootNode(): EmailNode {
  return {
    id: 'root',
    type: 'root',
    props: { nodeType: 'root', ...DEFAULT_ROOT_PROPS } as EmailNode['props'],
    children: [],
  };
}

const INITIAL_STATE: EmailEditorState = {
  templateId: undefined,
  templateName: 'Untitled email',
  nodes: [makeRootNode()],
  selectedNodeId: null,
  past: [],
  future: [],
  isDirty: false,
  isSaving: false,
  previewMode: 'desktop',
  draggingNodeId: null,
};

// ─── Helper: assign new ids recursively (for duplicate) ──────────────────────

function reassignIds(node: EmailNode): EmailNode {
  return {
    ...node,
    id: nanoid(8),
    children: node.children.map(reassignIds),
  };
}

// ─── Helper: push to undo history ────────────────────────────────────────────

function pushHistory(state: EmailEditorState): void {
  state.past.push(snapshot(state.nodes));
  if (state.past.length > MAX_HISTORY) state.past.shift();
  state.future = [];
  state.isDirty = true;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useEmailEditorStore = create<EmailEditorState & EmailEditorActions>()(
  immer((set) => ({
    ...INITIAL_STATE,

    init(templateId, name, nodes) {
      set((s) => {
        s.templateId = templateId;
        s.templateName = name;
        s.nodes = nodes.length ? nodes : [makeRootNode()];
        s.past = [];
        s.future = [];
        s.isDirty = false;
        s.selectedNodeId = null;
      });
    },

    selectNode(id) {
      set((s) => { s.selectedNodeId = id; });
    },

    insertNode(type, parentId, defaultProps = {}) {
      const newNode: EmailNode = {
        id: nanoid(8),
        type,
        props: { nodeType: type, ...defaultProps } as EmailNode['props'],
        children: [],
      };
      set((s) => {
        pushHistory(s);
        const parent = findNode(s.nodes, parentId);
        if (parent) {
          parent.children.push(newNode);
          s.selectedNodeId = newNode.id;
        }
      });
      return newNode;
    },

    insertNodeAt(type, parentId, index, defaultProps = {}) {
      const newNode: EmailNode = {
        id: nanoid(8),
        type,
        props: { nodeType: type, ...defaultProps } as EmailNode['props'],
        children: [],
      };
      set((s) => {
        pushHistory(s);
        insertAt(s.nodes, parentId, newNode, index);
        s.selectedNodeId = newNode.id;
      });
      return newNode;
    },

    moveNode(nodeId, toParentId, toIndex) {
      set((s) => {
        const nodeToMove = findNode(s.nodes, nodeId);
        if (!nodeToMove) return;
        pushHistory(s);
        const clone = snapshot([nodeToMove])[0]!;
        removeNode(s.nodes, nodeId);
        insertAt(s.nodes, toParentId, clone, toIndex);
      });
    },

    moveNodeRelative(nodeId, direction) {
      set((s) => {
        const parent = findParent(s.nodes, nodeId);
        if (!parent) return;
        const idx = parent.children.findIndex((c) => c.id === nodeId);
        if (idx === -1) return;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= parent.children.length) return;
        pushHistory(s);
        const [node] = parent.children.splice(idx, 1);
        parent.children.splice(targetIdx, 0, node!);
      });
    },

    updateNodeProps(id, props) {
      set((s) => {
        const node = findNode(s.nodes, id);
        if (!node) return;
        pushHistory(s);
        Object.assign(node.props as Record<string, unknown>, props);
      });
    },

    deleteNode(id) {
      set((s) => {
        if (id === 'root') return; // can't delete root
        pushHistory(s);
        removeNode(s.nodes, id);
        if (s.selectedNodeId === id) s.selectedNodeId = null;
      });
    },

    duplicateNode(id) {
      set((s) => {
        const node = findNode(s.nodes, id);
        const parent = findParent(s.nodes, id);
        if (!node || !parent) return;
        pushHistory(s);
        const clone = reassignIds(snapshot([node])[0]!);
        const idx = parent.children.findIndex((c) => c.id === id);
        parent.children.splice(idx + 1, 0, clone);
        s.selectedNodeId = clone.id;
      });
    },

    updateRootProps(props) {
      set((s) => {
        const root = s.nodes.find((n) => n.id === 'root');
        if (!root) return;
        pushHistory(s);
        Object.assign(root.props as Record<string, unknown>, props);
      });
    },

    undo() {
      set((s) => {
        const prev = s.past.pop();
        if (!prev) return;
        s.future.push(snapshot(s.nodes));
        s.nodes = prev;
        s.isDirty = s.past.length > 0;
      });
    },

    redo() {
      set((s) => {
        const next = s.future.pop();
        if (!next) return;
        s.past.push(snapshot(s.nodes));
        s.nodes = next;
        s.isDirty = true;
      });
    },

    setTemplateName(name) {
      set((s) => { s.templateName = name; s.isDirty = true; });
    },

    setPreviewMode(mode) {
      set((s) => { s.previewMode = mode; });
    },

    setDraggingNodeId(id) {
      set((s) => { s.draggingNodeId = id; });
    },

    markSaved() {
      set((s) => { s.isDirty = false; s.isSaving = false; });
    },

    setIsSaving(saving) {
      set((s) => { s.isSaving = saving; });
    },

    setNodes(nodes) {
      set((s) => { s.nodes = nodes; });
    },

    insertSectionWithColumns(columns, parentId, index, ratio) {
      const DEFAULT_SECTION_PROPS = { backgroundColor: '#ffffff', paddingTop: 16, paddingRight: 24, paddingBottom: 16, paddingLeft: 24, columns: 1 };
      const DEFAULT_COLUMN_PROPS = { backgroundColor: 'transparent', paddingTop: 0, paddingRight: 8, paddingBottom: 0, paddingLeft: 8, verticalAlign: 'top' };
      const sectionId = nanoid(8);
      const columnNodes: EmailNode[] = Array.from({ length: columns }, () => ({
        id: nanoid(8),
        type: 'column' as const,
        props: { nodeType: 'column', ...DEFAULT_COLUMN_PROPS } as EmailNode['props'],
        children: [],
      }));
      const section: EmailNode = {
        id: sectionId,
        type: 'section',
        props: {
          nodeType: 'section',
          ...DEFAULT_SECTION_PROPS,
          columns,
          ...(ratio ? { columnRatio: ratio } : {}),
        } as EmailNode['props'],
        children: columnNodes,
      };
      set((s) => {
        pushHistory(s);
        insertAt(s.nodes, parentId, section, index);
        s.selectedNodeId = sectionId;
        s.isDirty = true;
      });
    },
  })),
);

// ─── Selector hooks (memoised slices) ─────────────────────────────────────────

export const useSelectedNode = () =>
  useEmailEditorStore((s) =>
    s.selectedNodeId ? findNode(s.nodes, s.selectedNodeId) : null,
  );

export const useCanUndo = () => useEmailEditorStore((s) => s.past.length > 0);
export const useCanRedo = () => useEmailEditorStore((s) => s.future.length > 0);
export const useIsDirty = () => useEmailEditorStore((s) => s.isDirty);
export const useRootNode = () => useEmailEditorStore((s) => s.nodes.find((n) => n.id === 'root'));
