/**
 * Public API: /api/v1/templates/:id/render
 *
 * POST — Render a template to HTML with variables
 *
 * Body: { variables: { firstName: "John", ... } }
 * Returns: { html: "...", text: "..." }
 *
 * Auth: API key
 * Task #282
 */

import { NextRequest, NextResponse } from "next/server";
import { withApiKeyAuth } from "@cms/api-helpers/middleware/with-api-key-auth";
import { prisma } from "@cms/database";

export const POST = withApiKeyAuth(async (req, ctx, params) => {
  const id = params?.id;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const variables = (body.variables ?? {}) as Record<string, string>;

  // Find template
  const template = await prisma.emailTemplate.findFirst({
    where: {
      workspaceId: ctx.workspaceId,
      OR: [{ id }, { slug: id }],
    },
  });

  if (!template) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  // Replace {{variables}} in HTML and text
  let html = template.html;
  let text = template.text ?? "";
  let subject = template.subject;

  for (const [key, value] of Object.entries(variables)) {
    const pattern = new RegExp(`\\{\\{${key}\\}\\}`, "g");
    html = html.replace(pattern, value);
    text = text.replace(pattern, value);
    subject = subject.replace(pattern, value);
  }

  // If template has design JSON and react-email renderer is available,
  // render from the design tree instead
  if (template.design) {
    try {
      const { renderEmailTree, renderEmailTreeText } = await import("@/components/email-editor/ReactEmailRenderer");
      const designNodes = JSON.parse(template.design);
      // Apply variables to design nodes
      const processedNodes = applyVariablesToNodes(designNodes, variables) as Parameters<typeof renderEmailTree>[0];
      html = await renderEmailTree(processedNodes);
      text = await renderEmailTreeText(processedNodes);
    } catch {
      // Fall back to stored HTML if react-email render fails
    }
  }

  return NextResponse.json({
    data: {
      subject,
      html,
      text,
    },
  });
}, "templates:render");

/**
 * Recursively apply variables to all string props in email nodes.
 */
function applyVariablesToNodes(nodes: unknown[], variables: Record<string, string>): unknown[] {
  return JSON.parse(
    JSON.stringify(nodes).replace(/\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g, (match, key) => variables[key] ?? match)
  );
}
