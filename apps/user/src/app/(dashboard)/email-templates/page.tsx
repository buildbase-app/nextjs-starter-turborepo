/**
 * Email Templates listing page — /email-templates
 *
 * Sprint: Phase 1, Day 1-2 (#163) → Day 6 (#168) full CRUD
 */

import { TemplateList } from "@/components/email-editor/TemplateList";

export default function EmailTemplatesPage() {
  return <TemplateList />;
}

export const metadata = {
  title: "Email Templates",
};
