/**
 * GET /api/campaigns/track/unsubscribe?cid={campaignId}&rid={recipientId}
 * Records the first unsubscribe event and returns a confirmation page.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma, recordUnsubscribe, incrementCampaignCount } from "@cms/database";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const campaignId = searchParams.get("cid");
  const recipientId = searchParams.get("rid");

  if (campaignId && recipientId) {
    try {
      const wasFirst = await recordUnsubscribe(prisma, recipientId, campaignId);
      if (wasFirst) {
        await incrementCampaignCount(prisma, campaignId, "unsubscribeCount");
      }
    } catch {
      // swallow — must not break the response
    }
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Unsubscribed</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;
      display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px}
    .card{background:#fff;border-radius:12px;padding:48px 40px;text-align:center;
      max-width:420px;width:100%;box-shadow:0 1px 3px rgba(0,0,0,.08),0 4px 12px rgba(0,0,0,.05)}
    .icon{font-size:40px;margin-bottom:16px}
    h2{font-size:20px;font-weight:600;color:#111827;margin-bottom:8px}
    p{font-size:14px;color:#6b7280;line-height:1.6}
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">✓</div>
    <h2>You've been unsubscribed</h2>
    <p>You will no longer receive emails from this campaign.</p>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
