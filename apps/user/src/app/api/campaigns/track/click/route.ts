/**
 * GET /api/campaigns/track/click?cid={campaignId}&rid={recipientId}&url={encodedUrl}
 * Records the first click and redirects to the original URL.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma, incrementCampaignCount } from "@cms/database";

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
    new URL(targetUrl); // throws if invalid
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  if (campaignId && recipientId) {
    // Fire-and-forget — redirect must not wait for DB
    void (async () => {
      try {
        // Atomic: only count first click (clickedAt is currently null)
        const updated = await prisma.campaignRecipient.updateMany({
          where: { id: recipientId, campaignId, clickedAt: null },
          data: { clickedAt: new Date() },
        });
        if (updated.count > 0) {
          await incrementCampaignCount(prisma, campaignId, "clickCount");
        }
      } catch {
        // swallow
      }
    })();
  }

  return NextResponse.redirect(targetUrl);
}
