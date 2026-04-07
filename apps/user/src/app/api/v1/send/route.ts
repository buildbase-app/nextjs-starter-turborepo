/**
 * Public API: /api/v1/send
 *
 * POST — Send an email using a template
 *
 * Body:
 *   from?      - Sender address (overrides provider default)
 *   to         - Recipient address(es) (required)
 *   subject?   - Subject override (template subject used if omitted)
 *   template   - Template slug or ID (required)
 *   variables? - Key-value pairs substituted into the template
 *   tracking?  - { opens: boolean, clicks: boolean }
 *
 * Returns: { success: true, messageId: "msg_...", trackingId: "trk_..." }
 *
 * Auth: API key (Bearer rk_live_... or x-api-key header)
 */

import { NextResponse } from "next/server";
import { withApiKeyAuth } from "@cms/api-helpers/middleware/with-api-key-auth";
import {
  prisma,
  getEmailTemplateById,
  getEmailTemplateBySlug,
  getDefaultEmailProvider,
  getFirstActiveEmailProvider,
} from "@cms/database";
import { EmailService } from "@cms/email";

export const POST = withApiKeyAuth(async (req, ctx) => {
  // Lazily initialize the email service (singleton, safe to call multiple times)
  if (!EmailService.isInitialized()) {
    await EmailService.initialize(prisma);
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Bad Request", message: "Invalid JSON body" }, { status: 400 });
  }

  const {
    from,
    to,
    subject: subjectOverride,
    template,
    variables = {},
    tracking,
  } = body as {
    from?: string;
    to: string | string[];
    subject?: string;
    template: string;
    variables?: Record<string, string>;
    tracking?: { opens?: boolean; clicks?: boolean };
  };

  if (!to) {
    return NextResponse.json({ error: "Bad Request", message: "to is required" }, { status: 400 });
  }
  if (!template) {
    return NextResponse.json({ error: "Bad Request", message: "template is required" }, { status: 400 });
  }

  // Fetch template by id or slug, then verify it belongs to this workspace
  const tmpl = (await getEmailTemplateById(prisma, template)) ?? (await getEmailTemplateBySlug(prisma, template));

  if (!tmpl || tmpl.workspaceId !== ctx.workspaceId || !tmpl.isActive) {
    return NextResponse.json({ error: "Not Found", message: `Template "${template}" not found` }, { status: 404 });
  }

  // Render subject, HTML, and text with variables
  let html = tmpl.html;
  let text = tmpl.text ?? "";
  let subject = subjectOverride ?? tmpl.subject;

  for (const [key, value] of Object.entries(variables)) {
    const pattern = new RegExp(`\\{\\{${key}\\}\\}`, "g");
    html = html.replace(pattern, value);
    text = text.replace(pattern, value);
    subject = subject.replace(pattern, value);
  }

  // If template has a design tree, render it via react-email
  if (tmpl.design) {
    try {
      const { renderEmailTree, renderEmailTreeText } = await import("@/components/email-editor/ReactEmailRenderer");
      const designNodes = JSON.parse(tmpl.design) as Parameters<typeof renderEmailTree>[0];
      const processed = applyVariablesToNodes(designNodes as unknown[], variables) as Parameters<
        typeof renderEmailTree
      >[0];
      html = await renderEmailTree(processed);
      text = await renderEmailTreeText(processed);
    } catch {
      // Fall back to stored HTML if react-email render fails
    }
  }

  // Find the workspace's default email provider (fallback to first active)
  const provider =
    (await getDefaultEmailProvider(prisma, ctx.workspaceId)) ??
    (await getFirstActiveEmailProvider(prisma, ctx.workspaceId));

  const disableTracking = tracking?.opens === false && tracking?.clicks === false;

  try {
    const result = await EmailService.sendDirect({
      to,
      subject,
      html,
      text: text || undefined,
      from: from ? { email: from } : undefined,
      providerId: provider?.id,
      disableTracking,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Send Failed",
          message: (result.errors ?? []).join(", ") || "Email provider returned a failure",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
      trackingId: result.trackingId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ success: false, error: "Send Failed", message }, { status: 500 });
  }
}, "templates:send");

function applyVariablesToNodes(nodes: unknown[], variables: Record<string, string>): unknown[] {
  return JSON.parse(
    JSON.stringify(nodes).replace(/\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g, (match, key) => variables[key] ?? match)
  );
}
