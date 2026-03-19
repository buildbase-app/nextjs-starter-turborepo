/**
 * POST /api/campaigns/[id]/process-batch
 *
 * Processes the next batch of 50 pending recipients for a SENDING campaign.
 * Each call sends up to 50 emails and returns the remaining count.
 * The frontend calls this in a loop until completed=true.
 */
import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import {
  prisma,
  getCampaignById,
  getPendingRecipients,
  updateCampaignRecipient,
  incrementCampaignCount,
  getEmailTemplateById,
} from "@cms/database";
import type { CampaignStatus, CampaignRecipientStatus } from "@prisma/client";
import { EmailService } from "@cms/email/service";

export const runtime = "nodejs";
export const maxDuration = 60;

const BATCH_SIZE = 50;

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

// Simple variable substitution: replaces {{name}} style placeholders
function substituteVars(html: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((acc, [key, val]) => {
    return acc.replace(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "gi"), val);
  }, html);
}

// Inject open-tracking pixel before </body>
function addOpenPixel(html: string, pixelUrl: string): string {
  const tag = `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none;border:0" />`;
  if (html.includes("</body>")) return html.replace("</body>", `${tag}</body>`);
  return html + tag;
}

// Rewrite <a href="http..."> to click-tracking redirect
function rewriteLinks(html: string, rewriter: (url: string) => string): string {
  return html.replace(/href="(https?:\/\/[^"]+)"/gi, (_, url) => `href="${rewriter(url)}"`);
}

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id: campaignId } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, campaignId, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  if (campaign.status !== "SENDING") {
    return NextResponse.json({
      success: false,
      message: `Campaign is not in SENDING state (current: ${campaign.status})`,
    });
  }

  // Resolve base URL for tracking links
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "";

  // Get pending recipients
  const recipients = await getPendingRecipients(prisma, campaignId, BATCH_SIZE);

  if (recipients.length === 0) {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "SENT" as CampaignStatus, sentAt: new Date() },
    });
    return NextResponse.json({ success: true, processed: 0, remaining: 0, completed: true });
  }

  // Render template design JSON → HTML (template.html is always "", the source of truth is template.design)
  let templateHtml = "";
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
            templateHtml = await render(component as React.ReactElement);
          }
        }
      }
    } catch (err) {
      console.error("[process-batch] template render error:", err);
      // proceed with empty html — email still sends (subject only)
    }
  }

  // Initialize EmailService
  if (!EmailService.isInitialized()) {
    await EmailService.initialize(prisma);
  }

  // Process each recipient
  await Promise.allSettled(
    recipients.map(async recipient => {
      try {
        // Substitute recipient variables in HTML
        const vars: Record<string, string> = {
          name: recipient.name ?? "",
          email: recipient.email,
          ...((recipient.metadata as Record<string, string>) ?? {}),
        };
        let html = substituteVars(templateHtml, vars);

        // Add tracking
        if (campaign.trackingType === "OPENS" || campaign.trackingType === "ALL") {
          html = addOpenPixel(html, `${appUrl}/api/campaigns/track/open?cid=${campaignId}&rid=${recipient.id}`);
        }
        if (campaign.trackingType === "CLICKS" || campaign.trackingType === "ALL") {
          html = rewriteLinks(
            html,
            url =>
              `${appUrl}/api/campaigns/track/click?cid=${campaignId}&rid=${recipient.id}&url=${encodeURIComponent(url)}`
          );
        }

        const result = await EmailService.sendDirect({
          to: recipient.email,
          subject: campaign.subject,
          html,
          ...(campaign.fromName ? { from: campaign.fromName } : {}),
          ...(campaign.replyTo ? { replyTo: campaign.replyTo } : {}),
          disableTracking: true, // we handle tracking ourselves above
        });

        await updateCampaignRecipient(prisma, recipient.id, {
          status: (result.success ? "SENT" : "FAILED") as CampaignRecipientStatus,
          sentAt: new Date(),
          trackingId: result.trackingId,
        });

        if (result.success) {
          await incrementCampaignCount(prisma, campaignId, "sentCount");
        } else {
          await incrementCampaignCount(prisma, campaignId, "failedCount");
        }
      } catch {
        await updateCampaignRecipient(prisma, recipient.id, {
          status: "FAILED" as CampaignRecipientStatus,
        });
        await incrementCampaignCount(prisma, campaignId, "failedCount");
      }
    })
  );

  // Check remaining
  const remaining = await prisma.campaignRecipient.count({
    where: { campaignId, status: "PENDING" },
  });

  if (remaining === 0) {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "SENT" as CampaignStatus, sentAt: new Date() },
    });
  }

  return NextResponse.json({
    success: true,
    processed: recipients.length,
    remaining,
    completed: remaining === 0,
  });
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
