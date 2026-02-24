'use client';

import { useEffect } from 'react';
import type { EmailNode } from '@/types/email-editor';
import { useEmailEditorStore } from '@/store/email-editor/email-editor.store';
import { EmailEditor } from '@/components/email-editor/EmailEditor';

interface EmailEditorWrapperProps {
  templateId: string | undefined;
  templateName: string;
  designJson: string | null;
}

/**
 * Client wrapper that initialises the editor store from server-side data,
 * then renders the full EmailEditor.
 */
export function EmailEditorWrapper({
  templateId,
  templateName,
  designJson,
}: EmailEditorWrapperProps) {
  const { init } = useEmailEditorStore();

  useEffect(() => {
    let nodes: EmailNode[] = [];
    if (designJson) {
      try {
        nodes = JSON.parse(designJson) as EmailNode[];
      } catch {
        nodes = [];
      }
    }
    init(templateId ?? '', templateName, nodes);
  }, [templateId, templateName, designJson, init]);

  return (
    <EmailEditor
      templateId={templateId}
      templateName={templateName}
    />
  );
}
