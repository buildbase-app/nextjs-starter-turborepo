/**
 * Email Template Editor page — /email-templates/[id]
 *
 * Server component: fetches template data, passes to client EmailEditorWrapper.
 * Sprint: Phase 1, Day 2-3 (#164)
 */

import { notFound } from 'next/navigation';
import { getEmailTemplateById } from '@cms/database';
import { prisma } from '@cms/database';
import { EmailEditorWrapper } from './EmailEditorWrapper';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EmailEditorPage({ params }: PageProps) {
  const { id } = await params;

  // New template — render blank editor
  if (id === 'new') {
    return (
      <EmailEditorWrapper
        templateId={undefined}
        templateName="Untitled email"
        designJson={null}
      />
    );
  }

  // Load existing template from DB
  const template = await getEmailTemplateById(prisma, id);
  if (!template) notFound();

  return (
    <EmailEditorWrapper
      templateId={template.id}
      templateName={template.name}
      designJson={template.design ?? null}
    />
  );
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  if (id === 'new') return { title: 'New Email — Editor' };
  const template = await getEmailTemplateById(prisma, id).catch(() => null);
  return { title: template ? `${template.name} — Editor` : 'Email Editor' };
}
