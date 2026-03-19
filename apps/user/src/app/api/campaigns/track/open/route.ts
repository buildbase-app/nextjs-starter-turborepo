/**
 * GET /api/campaigns/track/open?cid={campaignId}&rid={recipientId}
 * Returns a 1×1 transparent GIF and records the first open event.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma, incrementCampaignCount } from "@cms/database";

export const runtime = "nodejs";

// 1×1 transparent GIF (base64)
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const campaignId = searchParams.get("cid");
  const recipientId = searchParams.get("rid");

  if (campaignId && recipientId) {
    // Fire-and-forget — tracking must never delay the pixel response
    void (async () => {
      try {
        // Atomic: only update if openedAt is currently null (first open only)
        const updated = await prisma.campaignRecipient.updateMany({
          where: { id: recipientId, campaignId, openedAt: null },
          data: { openedAt: new Date() },
        });
        if (updated.count > 0) {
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
