import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";

/**
 * POST /api/webhooks/failure-callback
 *
 * Called by QStash when webhook delivery permanently fails after all retries.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const webhookUrl = body?.url || body?.destination;

    if (!webhookUrl) {
      return NextResponse.json({ success: false, message: "Missing webhook URL" }, { status: 400 });
    }

    // Find webhook by URL and increment failure count
    const webhook = await prisma.webhook.findFirst({
      where: { url: webhookUrl, disabledAt: null },
    });

    if (webhook) {
      const newFailures = webhook.consecutiveFailures + 1;

      // Exponential backoff thresholds for auto-disable:
      // 3 failures: warning (could send notification)
      // 5 failures: throttle (reduce dispatch frequency)
      // 10 failures: auto-disable
      const shouldDisable = newFailures >= 10;

      await prisma.webhook.update({
        where: { id: webhook.id },
        data: {
          consecutiveFailures: newFailures,
          lastFailedAt: new Date(),
          ...(shouldDisable ? { disabledAt: new Date() } : {}),
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to process callback" }, { status: 500 });
  }
}
