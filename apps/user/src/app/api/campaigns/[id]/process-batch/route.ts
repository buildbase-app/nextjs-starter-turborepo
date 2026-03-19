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

/**
 * Variable substitution: replaces {{key}} and {{ key }} placeholders (case-insensitive).
 * Uses a replacer function so that $ in replacement values is not treated as a special pattern.
 * After all known variables are substituted, any remaining {{...}} placeholders are stripped
 * so that unresolved variables never appear in sent emails or tracking URLs.
 */
function substituteVars(html: string, vars: Record<string, string>): string {
  let result = Object.entries(vars).reduce((acc, [key, val]) => {
    const safeVal = String(val ?? "");
    // Escape any regex special chars that might appear in the key itself
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return acc.replace(
      new RegExp(`\\{\\{\\s*${escapedKey}\\s*\\}\\}`, "gi"),
      () => safeVal // arrow fn prevents $ interpretation
    );
  }, html);

  // Strip any remaining unresolved {{variable}} placeholders
  result = result.replace(/\{\{\s*[\w.]+\s*\}\}/g, "");

  return result;
}

/**
 * Inject a 1×1 open-tracking pixel just before </body> (case-insensitive).
 * Falls back to appending at end if no </body> tag is found.
 */
function addOpenPixel(html: string, pixelUrl: string): string {
  const tag = `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none;border:0" />`;
  const replaced = html.replace(/<\/body>/i, `${tag}</body>`);
  // If replace had no effect (no </body>), append at the end
  return replaced === html ? html + tag : replaced;
}

/**
 * Rewrite all absolute http/https href attributes (double- or single-quoted)
 * to route through the click-tracking redirect endpoint.
 * Skips URLs that are already tracking URLs to avoid double-wrapping.
 */
function rewriteLinks(html: string, rewriter: (url: string) => string, trackBase: string): string {
  const isTrackingUrl = (url: string) => url.startsWith(trackBase);

  // Double-quoted hrefs
  html = html.replace(/href="(https?:\/\/[^"]+)"/gi, (match, url: string) => {
    if (isTrackingUrl(url)) return match;
    return `href="${rewriter(url)}"`;
  });

  // Single-quoted hrefs
  html = html.replace(/href='(https?:\/\/[^']+)'/gi, (match, url: string) => {
    if (isTrackingUrl(url)) return match;
    return `href='${rewriter(url)}'`;
  });

  return html;
}

/**
 * Flatten a metadata JSON object into a string map.
 * Nested objects are dot-concatenated (e.g. { address: { city: "NYC" } } → { "address.city": "NYC" }).
 */
function flattenMetadata(obj: Record<string, unknown>, prefix = ""): Record<string, string> {
  return Object.entries(obj).reduce(
    (acc, [key, val]) => {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (val !== null && typeof val === "object" && !Array.isArray(val)) {
        Object.assign(acc, flattenMetadata(val as Record<string, unknown>, fullKey));
      } else {
        acc[fullKey] = String(val ?? "");
      }
      return acc;
    },
    {} as Record<string, string>
  );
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

  // Base URL for tracking links — must be an absolute URL for email clients
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "");

  // Get pending recipients
  const recipients = await getPendingRecipients(prisma, campaignId, BATCH_SIZE);

  if (recipients.length === 0) {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "SENT" as CampaignStatus, sentAt: new Date() },
    });
    return NextResponse.json({ success: true, processed: 0, remaining: 0, completed: true });
  }

  // Render template design JSON → HTML
  // template.html is always "" — the source of truth is template.design (EmailNode JSON)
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
      // proceed with empty html — email still sends with subject only
    }
  }

  // Initialize EmailService
  if (!EmailService.isInitialized()) {
    await EmailService.initialize(prisma);
  }

  const trackBase = `${appUrl}/api/campaigns/track`;

  // Process each recipient in parallel
  await Promise.allSettled(
    recipients.map(async recipient => {
      try {
        // Build variable map: built-ins + all flattened metadata fields
        const metadata = recipient.metadata ? flattenMetadata(recipient.metadata as Record<string, unknown>) : {};

        const vars: Record<string, string> = {
          name: recipient.name ?? "",
          first_name: (recipient.name ?? "").split(" ")[0] ?? "",
          email: recipient.email,
          ...metadata,
        };

        // 1. Substitute all {{variable}} placeholders
        let html = substituteVars(templateHtml, vars);

        // 2. Inject open-tracking pixel (before </body>)
        if (campaign.trackingType === "OPENS" || campaign.trackingType === "ALL") {
          const pixelUrl = `${appUrl}/api/campaigns/track/open?cid=${campaignId}&rid=${recipient.id}`;
          html = addOpenPixel(html, pixelUrl);
        }

        // 3. Rewrite all absolute links to click-tracking redirect
        if (campaign.trackingType === "CLICKS" || campaign.trackingType === "ALL") {
          html = rewriteLinks(
            html,
            url =>
              `${appUrl}/api/campaigns/track/click?cid=${campaignId}&rid=${recipient.id}&url=${encodeURIComponent(url)}`,
            trackBase
          );
        }

        const result = await EmailService.sendDirect({
          to: recipient.email,
          subject: campaign.subject,
          html,
          ...(campaign.fromName ? { from: campaign.fromName } : {}),
          ...(campaign.replyTo ? { replyTo: campaign.replyTo } : {}),
          disableTracking: true, // campaign handles its own tracking above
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
      } catch (err) {
        console.error(`[process-batch] recipient ${recipient.email} error:`, err);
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
