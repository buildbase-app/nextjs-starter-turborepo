/**
 * GET /api/cron/process-scheduled-campaigns
 *
 * Finds all SCHEDULED campaigns whose scheduledAt <= now and transitions
 * them to SENDING so the frontend (or a subsequent batch processor) picks them up.
 *
 * Secured by CRON_SECRET via withCronCheck.
 * Configure in vercel.json: { "crons": [{ "path": "/api/cron/process-scheduled-campaigns", "schedule": "* * * * *" }] }
 */
import { NextRequest, NextResponse } from "next/server";
import { withCronCheck } from "@cms/api-helpers/middleware/with-cron-check";
import { prisma, getDueScheduledCampaigns, setCampaignStatus } from "@cms/database";

export const runtime = "nodejs";

async function handler(_request: NextRequest): Promise<NextResponse> {
  const dueCampaigns = await getDueScheduledCampaigns(prisma);

  if (dueCampaigns.length === 0) {
    return NextResponse.json({ triggered: 0 });
  }

  const triggered: string[] = [];
  for (const campaign of dueCampaigns) {
    try {
      await setCampaignStatus(prisma, campaign.id, "SENDING");
      triggered.push(campaign.id);
    } catch (err) {
      console.error(`[cron/process-scheduled] failed to trigger campaign ${campaign.id}:`, err);
    }
  }

  return NextResponse.json({ triggered: triggered.length, campaignIds: triggered });
}

// Disable idempotency so this runs on every cron tick (every minute)
export const GET = withCronCheck(handler, { enableIdempotency: false });
