"use client";

import { useEffect } from "react";
import type { EmailNode } from "@/types/email-editor";
import { useEmailEditorStore } from "@/store/email-editor/email-editor.store";
import { EmailEditor } from "@/components/email-editor/EmailEditor";

/**
 * Recursively ensure every node has a `children` array.
 * Stored/imported JSON may omit `children` on leaf nodes, which crashes
 * the store helpers that call `node.children.map(...)` unconditionally.
 */
function normalizeNodes(nodes: unknown): EmailNode[] {
  if (!Array.isArray(nodes)) return [];
  return nodes.map(n => ({
    ...(n as EmailNode),
    children: normalizeNodes((n as EmailNode).children),
  }));
}

interface EmailEditorWrapperProps {
  templateId: string | undefined;
  templateName: string;
  designJson: string | null;
}

/**
 * Client wrapper that initialises the editor store from server-side data,
 * then renders the full EmailEditor.
 *
 * Autosave is managed by EditorToolbar via useTemplateSave — do NOT call
 * useTemplateSave here, as it would create a second autosave timer that
 * races with the one in EditorToolbar and triggers repeated saves.
 */
export function EmailEditorWrapper({ templateId, templateName, designJson }: EmailEditorWrapperProps) {
  // Use a selector so this component only re-renders when `init` itself
  // changes (which never happens), not on every store state update.
  const init = useEmailEditorStore(s => s.init);

  useEffect(() => {
    let nodes: EmailNode[] = [];
    if (designJson) {
      try {
        nodes = normalizeNodes(JSON.parse(designJson) as EmailNode[]);
      } catch {
        nodes = [];
      }
    }
    init(templateId ?? "", templateName, nodes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, templateName, designJson]);
  // `init` is intentionally excluded: it's a stable store action (never
  // changes reference), and including it would re-run on every store update.

  return <EmailEditor templateId={templateId} templateName={templateName} />;
}
