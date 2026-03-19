/**
 * GET /api/campaigns/track/open?cid={campaignId}&rid={recipientId}
 * Returns a 1×1 transparent GIF and records the open event.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma, updateCampaignRecipient, incrementCampaignCount } from "@cms/database";

export const runtime = "nodejs";

// 1×1 transparent GIF (base64)
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const campaignId = searchParams.get("cid");
  const recipientId = searchParams.get("rid");

  if (campaignId && recipientId) {
    // Fire-and-forget: update recipient + campaign metrics
    void (async () => {
      try {
        const recipient = await prisma.campaignRecipient.findFirst({
          where: { id: recipientId, campaignId },
          select: { id: true, openedAt: true },
        });
        // Only count the first open
        if (recipient && !recipient.openedAt) {
          await updateCampaignRecipient(prisma, recipientId, { openedAt: new Date() });
          await incrementCampaignCount(prisma, campaignId, "openCount");
        }
      } catch {
        // swallow — tracking must not break email rendering
      }
    })();
  }

  return new NextResponse(PIXEL, {
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
