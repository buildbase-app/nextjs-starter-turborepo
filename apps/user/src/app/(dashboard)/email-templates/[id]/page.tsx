/**
 * Email Template Editor page — /email-templates/[id]
 *
 * Loads the template from DB, initialises the Zustand store,
 * then renders the full DnD editor.
 *
 * Sprint: Phase 1, Day 1-2 (#163)
 */

import { notFound } from 'next/navigation';
import { EmailEditorWrapper } from './EmailEditorWrapper';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EmailEditorPage({ params }: PageProps) {
  const { id } = await params;

  // For new templates, render blank editor
  if (id === 'new') {
    return (
      <EmailEditorWrapper
        templateId={undefined}
        templateName="Untitled email"
        designJson={null}
      />
    );
  }

  // TODO: fetch template from DB using server action / API
  // For now, render with empty design (data layer wired in Day 6, task #168)
  const template = { id, name: 'Email template', design: null };
  if (!template) notFound();

  return (
    <EmailEditorWrapper
      templateId={template.id}
      templateName={template.name}
      designJson={template.design}
    />
  );
}

export const metadata = {
  title: 'Email Editor',
};
