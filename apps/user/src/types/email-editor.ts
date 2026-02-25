/**
 * EmailNode — core data model for the DnD email editor.
 *
 * The entire email is stored as a tree of EmailNode objects.
 * This JSON tree is persisted in EmailTemplate.design (String field).
 *
 * Tree shape:
 *   EmailRoot
 *     └─ Section (1..n)
 *          └─ Column (1..3)
 *               └─ ContentBlock (0..n)
 *
 * Sprint: Phase 1, Day 1-2 (#163)
 */

// ─── Block type registry ──────────────────────────────────────────────────────

/** Layout blocks — structural containers */
export type LayoutBlockType =
  | 'section'    // Full-width row container
  | 'column'     // Column within a section
  | 'container'  // Generic constrained container
  | 'row';       // Explicit row (used inside containers)

/** Content blocks — leaf nodes with renderable content */
export type ContentBlockType =
  | 'text'       // Paragraph / rich text
  | 'heading'    // H1–H4 heading
  | 'image'      // Responsive image
  | 'button'     // CTA button
  | 'divider'    // Horizontal rule
  | 'spacer'     // Vertical whitespace
  | 'html';      // Raw HTML escape hatch

export type EmailNodeType = 'root' | LayoutBlockType | ContentBlockType;

// ─── Per-block props ──────────────────────────────────────────────────────────

export interface RootProps {
  backgroundColor: string;
  fontFamily: string;
  contentWidth: number;    // px, default 600
  subject: string;
  previewText: string;
}

export interface SectionProps {
  backgroundColor: string;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  columns: number;          // 1 | 2 | 3 — controls how many column children
  columnRatio?: string;     // e.g. '1:2', '2:1', equal by default
}

export interface ColumnProps {
  backgroundColor: string;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  verticalAlign: 'top' | 'middle' | 'bottom';
  width?: string;           // e.g. '50%'
}

export interface TextProps {
  content: string;          // HTML string (from inline editor)
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold' | '300' | '500' | '600' | '700';
  color: string;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  lineHeight: number;       // e.g. 1.5
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  linkColor: string;
}

export interface HeadingProps extends Omit<TextProps, 'fontWeight'> {
  level: 1 | 2 | 3 | 4;
  fontWeight: 'bold' | '700' | '800' | '900';
}

export interface ImageProps {
  src: string;
  alt: string;
  width: number | string;   // px or '%'
  height: 'auto' | number;
  borderRadius: number;
  linkUrl?: string;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
}

export interface ButtonProps {
  label: string;
  href: string;
  backgroundColor: string;
  textColor: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold' | '600';
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  borderRadius: number;
  align: 'left' | 'center' | 'right';
  fullWidth: boolean;
}

export interface DividerProps {
  color: string;
  thickness: number;        // px
  width: string;            // e.g. '100%', '80%'
  marginTop: number;
  marginBottom: number;
  style: 'solid' | 'dashed' | 'dotted';
}

export interface SpacerProps {
  height: number;           // px
}

export interface HtmlProps {
  content: string;          // raw HTML
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
}

// ─── Discriminated union of block props ───────────────────────────────────────

export type EmailNodeProps =
  | ({ nodeType: 'root' }      & RootProps)
  | ({ nodeType: 'section' }   & SectionProps)
  | ({ nodeType: 'column' }    & ColumnProps)
  | ({ nodeType: 'row' }       & Record<string, never>)
  | ({ nodeType: 'container' } & Record<string, never>)
  | ({ nodeType: 'text' }      & TextProps)
  | ({ nodeType: 'heading' }   & HeadingProps)
  | ({ nodeType: 'image' }     & ImageProps)
  | ({ nodeType: 'button' }    & ButtonProps)
  | ({ nodeType: 'divider' }   & DividerProps)
  | ({ nodeType: 'spacer' }    & SpacerProps)
  | ({ nodeType: 'html' }      & HtmlProps);

// ─── Core node ────────────────────────────────────────────────────────────────

export interface EmailNode {
  /** Unique node identifier (nanoid) */
  id: string;
  /** Block type — determines rendering + valid children */
  type: EmailNodeType;
  /** Type-specific configurable properties */
  props: Partial<EmailNodeProps>;
  /** Child nodes (empty array for leaf content blocks) */
  children: EmailNode[];
}

// ─── Editor state ─────────────────────────────────────────────────────────────

export interface EmailEditorState {
  /** Template DB id (undefined for new/unsaved templates) */
  templateId: string | undefined;
  /** Template display name */
  templateName: string;
  /** The root EmailNode tree */
  nodes: EmailNode[];
  /** ID of the currently selected node (null = email settings) */
  selectedNodeId: string | null;
  /** Undo history stack (snapshots of nodes) */
  past: EmailNode[][];
  /** Redo history stack */
  future: EmailNode[][];
  /** Whether the template has unsaved changes */
  isDirty: boolean;
  /** Whether an async save is in flight */
  isSaving: boolean;
  /** Current preview mode */
  previewMode: 'desktop' | 'mobile';
  /** ID of node being actively dragged (from block palette or canvas) */
  draggingNodeId: string | null;
}

// ─── Block palette catalogue ──────────────────────────────────────────────────

export interface BlockCatalogueItem {
  type: EmailNodeType;
  label: string;
  description?: string;
  category: 'layout' | 'content' | 'media' | 'utility';
  icon: string;             // Lucide icon name
  defaultProps: Partial<EmailNodeProps>;
  defaultChildren?: Omit<EmailNode, 'id'>[];
}

// ─── Default props factory ────────────────────────────────────────────────────

export const DEFAULT_SECTION_PROPS: SectionProps = {
  backgroundColor: '#ffffff',
  paddingTop: 16,
  paddingRight: 24,
  paddingBottom: 16,
  paddingLeft: 24,
  columns: 1,
};

export const DEFAULT_COLUMN_PROPS: ColumnProps = {
  backgroundColor: 'transparent',
  paddingTop: 0,
  paddingRight: 8,
  paddingBottom: 0,
  paddingLeft: 8,
  verticalAlign: 'top',
};

export const DEFAULT_TEXT_PROPS: TextProps = {
  content: '<p>Add your text here</p>',
  fontSize: 14,
  fontFamily: 'Arial, sans-serif',
  fontWeight: 'normal',
  color: '#374151',
  textAlign: 'left',
  lineHeight: 1.6,
  paddingTop: 8,
  paddingRight: 0,
  paddingBottom: 8,
  paddingLeft: 0,
  linkColor: '#6366F1',
};

export const DEFAULT_HEADING_PROPS: HeadingProps = {
  content: 'Heading',
  level: 2,
  fontSize: 24,
  fontFamily: 'Arial, sans-serif',
  fontWeight: '700',
  color: '#111827',
  textAlign: 'left',
  lineHeight: 1.2,
  paddingTop: 16,
  paddingRight: 0,
  paddingBottom: 8,
  paddingLeft: 0,
  linkColor: '#6366F1',
};

export const DEFAULT_BUTTON_PROPS: ButtonProps = {
  label: 'Click here',
  href: '#',
  backgroundColor: '#6366F1',
  textColor: '#ffffff',
  fontSize: 14,
  fontWeight: '600',
  paddingTop: 12,
  paddingRight: 24,
  paddingBottom: 12,
  paddingLeft: 24,
  borderRadius: 6,
  align: 'center',
  fullWidth: false,
};

export const DEFAULT_IMAGE_PROPS: ImageProps = {
  src: 'https://placehold.co/600x200',
  alt: 'Image',
  width: '100%',
  height: 'auto',
  borderRadius: 0,
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  paddingLeft: 0,
};

export const DEFAULT_DIVIDER_PROPS: DividerProps = {
  color: '#e5e7eb',
  thickness: 1,
  width: '100%',
  marginTop: 16,
  marginBottom: 16,
  style: 'solid',
};

export const DEFAULT_SPACER_PROPS: SpacerProps = {
  height: 32,
};

export const DEFAULT_ROOT_PROPS: RootProps = {
  backgroundColor: '#f9fafb',
  fontFamily: 'Arial, sans-serif',
  contentWidth: 600,
  subject: '',
  previewText: '',
};
