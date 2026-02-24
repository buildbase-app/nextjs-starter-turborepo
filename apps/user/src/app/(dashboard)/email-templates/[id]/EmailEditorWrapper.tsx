"use client";

import { useEffect } from "react";
import type { EmailNode } from "@/types/email-editor";
import { useEmailEditorStore } from "@/store/email-editor/email-editor.store";
import { EmailEditor } from "@/components/email-editor/EmailEditor";
import { useTemplateSave } from "@/hooks/useTemplateSave";

interface EmailEditorWrapperProps {
  templateId: string | undefined;
  templateName: string;
  designJson: string | null;
}

/**
 * Client wrapper that initialises the editor store from server-side data,
 * activates autosave, then renders the full EmailEditor.
 */
export function EmailEditorWrapper({ templateId, templateName, designJson }: EmailEditorWrapperProps) {
  const { init } = useEmailEditorStore();

  // Activate autosave (hook registers effect internally)
  useTemplateSave();

  useEffect(() => {
    let nodes: EmailNode[] = [];
    if (designJson) {
      try {
        nodes = JSON.parse(designJson) as EmailNode[];
      } catch {
        nodes = [];
      }
    }
    init(templateId ?? "", templateName, nodes);
  }, [templateId, templateName, designJson, init]);

  return <EmailEditor templateId={templateId} templateName={templateName} />;
}
