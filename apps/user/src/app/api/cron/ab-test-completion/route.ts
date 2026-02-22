import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { invalidateLinkCache } from "@/lib/cache/link-cache";

/**
 * POST /api/cron/ab-test-completion
 * Completes a specific A/B test by linkId, or processes all overdue tests.
 * Called by QStash scheduled delay or cron.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const secret = request.headers.get("x-internal-secret");
    const expectedSecret = process.env.INTERNAL_API_SECRET;
    if (!expectedSecret || secret !== expectedSecret) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { linkId } = body as { linkId?: string };

    if (linkId) {
      // Complete a specific test
      const link = await prisma.link.findUnique({
        where: { id: linkId },
        select: { id: true, domain: true, key: true, testStartedAt: true, testCompletedAt: true },
      });

      if (link && link.testStartedAt && !link.testCompletedAt) {
        await prisma.link.update({
          where: { id: linkId },
          data: { testCompletedAt: new Date() },
        });
        invalidateLinkCache(link.domain, link.key).catch(() => {});
        return NextResponse.json({ success: true, data: { completed: [linkId] } });
      }

      return NextResponse.json({ success: true, data: { completed: [] } });
    }

    // Batch: find all tests that have been running for more than 30 days without completion
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const overdueTests = await prisma.link.findMany({
      where: {
        testStartedAt: { lte: thirtyDaysAgo },
        testCompletedAt: null,
        testVariants: { not: null },
      },
      select: { id: true, domain: true, key: true },
      take: 100,
    });

    const completedIds: string[] = [];
    for (const link of overdueTests) {
      await prisma.link.update({
        where: { id: link.id },
        data: { testCompletedAt: new Date() },
      });
      invalidateLinkCache(link.domain, link.key).catch(() => {});
      completedIds.push(link.id);
    }

    return NextResponse.json({ success: true, data: { completed: completedIds } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to complete A/B tests";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
