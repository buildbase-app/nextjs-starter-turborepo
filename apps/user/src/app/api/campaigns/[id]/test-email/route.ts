/**
 * POST /api/campaigns/[id]/test-email
 * Renders the campaign template with preview placeholder values and sends it to the given address.
 */
import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getCampaignById, getEmailTemplateById } from "@cms/database";
import { EmailService } from "@cms/email/service";

export const runtime = "nodejs";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id: campaignId } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, campaignId, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  const body = (await request.json()) as { to?: string };
  const to = body.to?.trim();
  if (!to?.includes("@")) {
    return NextResponse.json({ error: 'Valid "to" email address is required' }, { status: 400 });
  }

  // Render template if set
  let html = "";
  if (campaign.templateId) {
    try {
      const template = await getEmailTemplateById(prisma, campaign.templateId);
      if (template?.design && template.design !== "[]") {
        const { EmailNodeToReact } = await import("@/components/email-editor/ReactEmailRenderer");
        const { render } = await import("@react-email/components");
        const nodes = JSON.parse(template.design) as import("@/types/email-editor").EmailNode[];
        if (nodes.length > 0) {
          const rootNode = nodes.find(n => n.type === "root");
          if (rootNode) {
            const component = EmailNodeToReact({ node: rootNode });
            html = await render(component as React.ReactElement);
          }
        }
      }
    } catch (err) {
      console.error("[test-email] template render error:", err);
    }
  }

  // Substitute placeholders with preview values
  const previewVars: Record<string, string> = {
    name: "Preview User",
    first_name: "Preview",
    email: to,
    unsubscribe_url: "#",
  };
  let finalHtml = Object.entries(previewVars).reduce((acc, [key, val]) => {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return acc.replace(new RegExp(`\\{\\{\\s*${escapedKey}\\s*\\}\\}`, "gi"), () => val);
  }, html);
  finalHtml = finalHtml.replace(/\{\{\s*[\w.]+\s*\}\}/g, "");

  if (!EmailService.isInitialized()) {
    await EmailService.initialize(prisma);
  }

  const result = await EmailService.sendDirect({
    to,
    subject: `[TEST] ${campaign.subject}`,
    html: finalHtml,
    ...(campaign.replyTo ? { replyTo: campaign.replyTo } : {}),
    disableTracking: true,
  });

  if (!result.success) {
    return NextResponse.json({ error: result.errors?.[0] ?? "Failed to send test email" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
