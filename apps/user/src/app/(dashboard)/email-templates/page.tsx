/**
 * Email Templates listing page — /email-templates
 *
 * Sprint: Phase 1, Day 1-2 (#163)
 * Full CRUD wired in Day 6 (#168).
 */

import Link from 'next/link';
import { Plus, Mail } from 'lucide-react';

export default function EmailTemplatesPage() {
  return (
    <div style={{ padding: 32, maxWidth: 1000, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Email Templates</h1>
          <p style={{ fontSize: 14, color: '#94A3B8', marginTop: 4 }}>
            Build and manage your email templates
          </p>
        </div>
        <Link
          href="/email-templates/new"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: '#6366F1',
            color: '#fff',
            padding: '10px 18px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <Plus size={16} />
          New template
        </Link>
      </div>

      {/* Empty state */}
      <div style={{
        border: '2px dashed #1E293B',
        borderRadius: 12,
        padding: 64,
        textAlign: 'center',
        color: '#475569',
      }}>
        <Mail size={36} style={{ margin: '0 auto 12px', display: 'block', color: '#334155' }} />
        <p style={{ fontSize: 15, fontWeight: 500, color: '#94A3B8', margin: '0 0 8px' }}>
          No templates yet
        </p>
        <p style={{ fontSize: 13, margin: '0 0 20px' }}>
          Create your first email template to get started
        </p>
        <Link
          href="/email-templates/new"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: '#1A1A24',
            color: '#94A3B8',
            padding: '8px 16px',
            borderRadius: 8,
            fontSize: 13,
            border: '1px solid #1E293B',
            textDecoration: 'none',
          }}
        >
          <Plus size={14} />
          Create template
        </Link>
      </div>
    </div>
  );
}

export const metadata = {
  title: 'Email Templates',
};
