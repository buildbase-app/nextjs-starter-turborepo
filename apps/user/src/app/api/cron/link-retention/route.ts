import { NextRequest, NextResponse } from "next/server";
import { prisma, getLinksForRetentionCleanup, bulkDeleteLinks } from "@cms/database";
import { invalidateLinkCacheMany } from "@/lib/cache/link-cache";

const BATCH_SIZE = 100;

/**
 * POST /api/cron/link-retention
 *
 * Cron job to clean up expired links based on domain retention policy.
 * Should be called by a cron service (e.g., Vercel Cron).
 * Protected by CRON_SECRET environment variable.
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    // Find domains with retention policies
    const domains = await prisma.domain.findMany({
      where: {
        linkRetentionDays: { not: null },
        verified: true,
      },
      select: {
        slug: true,
        linkRetentionDays: true,
      },
    });

    let totalDeleted = 0;

    for (const domain of domains) {
      if (!domain.linkRetentionDays || domain.linkRetentionDays <= 0) continue;

      // Process in batches
      let hasMore = true;
      while (hasMore) {
        const links = await getLinksForRetentionCleanup(domain.slug, domain.linkRetentionDays, BATCH_SIZE);

        if (links.length === 0) {
          hasMore = false;
          break;
        }

        const ids = links.map(l => l.id);
        const deleted = await bulkDeleteLinks(ids);
        totalDeleted += deleted;

        // Invalidate cache for deleted links
        invalidateLinkCacheMany(links.map(l => ({ domain: l.domain, key: l.key }))).catch(() => {});

        if (links.length < BATCH_SIZE) {
          hasMore = false;
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: { domainsProcessed: domains.length, linksDeleted: totalDeleted },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to run retention cleanup";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const POST = handlePOST;
