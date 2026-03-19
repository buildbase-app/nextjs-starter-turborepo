/**
 * GET /api/cron/process-sending-campaigns
 *
 * Finds all campaigns in SENDING status and processes one batch (50 recipients)
 * for each of them. Called every minute via Vercel Cron.
 *
 * This is the server-side equivalent of the frontend's process-batch polling loop.
 * It ensures scheduled campaigns actually send without a browser session being open.
 *
 * Configure in vercel.json alongside process-scheduled-campaigns.
 */
import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { withCronCheck } from "@cms/api-helpers/middleware/with-cron-check";
import {
  prisma,
  getPendingRecipients,
  updateCampaignRecipient,
  incrementCampaignCount,
  getEmailTemplateById,
  countPendingRecipients,
  markCampaignSent,
  getSendingCampaigns,
} from "@cms/database";
import type { CampaignRecipientStatus } from "@prisma/client";
import { EmailService } from "@cms/email/service";

export const runtime = "nodejs";
export const maxDuration = 60;

const BATCH_SIZE = 50;

function substituteVars(html: string, vars: Record<string, string>): string {
  let result = Object.entries(vars).reduce((acc, [key, val]) => {
    const safeVal = String(val ?? "");
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return acc.replace(new RegExp(`\\{\\{\\s*${escapedKey}\\s*\\}\\}`, "gi"), () => safeVal);
  }, html);
  result = result.replace(/\{\{\s*[\w.]+\s*\}\}/g, "");
  return result;
}

function addOpenPixel(html: string, pixelUrl: string): string {
  const tag = `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none;border:0" />`;
  const replaced = html.replace(/<\/body>/i, `${tag}</body>`);
  return replaced === html ? html + tag : replaced;
}

function rewriteLinks(html: string, rewriter: (url: string) => string, trackBase: string): string {
  const isTrackingUrl = (url: string) => url.startsWith(trackBase);
  html = html.replace(/href="(https?:\/\/[^"]+)"/gi, (match, url: string) => {
    if (isTrackingUrl(url)) return match;
    return `href="${rewriter(url)}"`;
  });
  html = html.replace(/href='(https?:\/\/[^']+)'/gi, (match, url: string) => {
    if (isTrackingUrl(url)) return match;
    return `href='${rewriter(url)}'`;
  });
  return html;
}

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

async function handler(_request: NextRequest): Promise<NextResponse> {
  // Find all campaigns currently in SENDING state
  const sendingCampaigns = await getSendingCampaigns(prisma);

  if (sendingCampaigns.length === 0) {
    return NextResponse.json({ processed: 0, campaigns: [] });
  }

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "");

  if (!EmailService.isInitialized()) {
    await EmailService.initialize(prisma);
  }

  const results: { id: string; sent: number; remaining: number; completed: boolean }[] = [];

  for (const campaign of sendingCampaigns) {
    // Render template once per campaign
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
        console.error(`[cron/process-sending] template render error for ${campaign.id}:`, err);
      }
    }

    const recipients = await getPendingRecipients(prisma, campaign.id, BATCH_SIZE);

    if (recipients.length === 0) {
      await markCampaignSent(prisma, campaign.id);
      results.push({ id: campaign.id, sent: 0, remaining: 0, completed: true });
      continue;
    }

    const trackBase = `${appUrl}/api/campaigns/track`;

    await Promise.allSettled(
      recipients.map(async recipient => {
        try {
          const metadata = recipient.metadata ? flattenMetadata(recipient.metadata as Record<string, unknown>) : {};
          const vars: Record<string, string> = {
            name: recipient.name ?? "",
            first_name: (recipient.name ?? "").split(" ")[0] ?? "",
            email: recipient.email,
            unsubscribe_url: `${appUrl}/api/campaigns/track/unsubscribe?cid=${campaign.id}&rid=${recipient.id}`,
            ...metadata,
          };

          let html = substituteVars(templateHtml, vars);

          if (campaign.trackingType === "OPENS" || campaign.trackingType === "ALL") {
            html = addOpenPixel(html, `${appUrl}/api/campaigns/track/open?cid=${campaign.id}&rid=${recipient.id}`);
          }
          if (campaign.trackingType === "CLICKS" || campaign.trackingType === "ALL") {
            html = rewriteLinks(
              html,
              url =>
                `${appUrl}/api/campaigns/track/click?cid=${campaign.id}&rid=${recipient.id}&url=${encodeURIComponent(url)}`,
              trackBase
            );
          }

          const result = await EmailService.sendDirect({
            to: recipient.email,
            subject: campaign.subject,
            html,
            ...(campaign.replyTo ? { replyTo: campaign.replyTo } : {}),
            disableTracking: true,
          });

          await updateCampaignRecipient(prisma, recipient.id, {
            status: (result.success ? "SENT" : "FAILED") as CampaignRecipientStatus,
            sentAt: new Date(),
            trackingId: result.trackingId,
          });

          if (result.success) {
            await incrementCampaignCount(prisma, campaign.id, "sentCount");
          } else {
            await incrementCampaignCount(prisma, campaign.id, "failedCount");
          }
        } catch (err) {
          console.error(`[cron/process-sending] recipient ${recipient.email} error:`, err);
          await updateCampaignRecipient(prisma, recipient.id, {
            status: "FAILED" as CampaignRecipientStatus,
          });
          await incrementCampaignCount(prisma, campaign.id, "failedCount");
        }
      })
    );

    const remaining = await countPendingRecipients(prisma, campaign.id);
    if (remaining === 0) {
      await markCampaignSent(prisma, campaign.id);
    }

    results.push({ id: campaign.id, sent: recipients.length, remaining, completed: remaining === 0 });
  }

  return NextResponse.json({ processed: results.length, campaigns: results });
}

export const GET = withCronCheck(handler, { enableIdempotency: false });
