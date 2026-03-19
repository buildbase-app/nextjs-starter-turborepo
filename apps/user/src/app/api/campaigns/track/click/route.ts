/**
 * GET /api/campaigns/track/click?cid={campaignId}&rid={recipientId}&url={encodedUrl}
 * Records the click and redirects to the original URL.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma, updateCampaignRecipient, incrementCampaignCount } from "@cms/database";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const campaignId = searchParams.get("cid");
  const recipientId = searchParams.get("rid");
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  // Decode and validate the target URL
  let targetUrl: string;
  try {
    targetUrl = decodeURIComponent(url);
    new URL(targetUrl); // validate
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  if (campaignId && recipientId) {
    void (async () => {
      try {
        const recipient = await prisma.campaignRecipient.findFirst({
          where: { id: recipientId, campaignId },
          select: { id: true, clickedAt: true },
        });
        // Only count the first click
        if (recipient && !recipient.clickedAt) {
          await updateCampaignRecipient(prisma, recipientId, { clickedAt: new Date() });
          await incrementCampaignCount(prisma, campaignId, "clickCount");
        }
      } catch {
        // swallow
      }
    })();
  }

  return NextResponse.redirect(targetUrl);
}
