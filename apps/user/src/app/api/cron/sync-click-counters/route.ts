import { NextRequest, NextResponse } from "next/server";
import { withCronCheck } from "@cms/api-helpers/middleware/with-cron-check";
import { prisma } from "@cms/database";
import { defaultCacheService } from "@cms/cache/factory";

const KEY_PREFIX = "link:clicks:";

interface CounterUpdate {
  linkId: string;
  clicks: number;
}

/**
 * Scan cache for all link click counter keys and collect them
 */
async function scanClickCounters(): Promise<CounterUpdate[]> {
  const updates: CounterUpdate[] = [];
  const keys = await defaultCacheService.keys(`${KEY_PREFIX}*`);

  for (const key of keys) {
    const linkId = key.replace(KEY_PREFIX, "");
    const result = await defaultCacheService.get<number>(key);
    const clicks = result.data;
    if (clicks && clicks > 0) {
      await defaultCacheService.delete(key);
      updates.push({ linkId, clicks });
    }
  }

  return updates;
}

/**
 * Batch update link click counters in MongoDB
 */
async function syncCountersToDatabase(updates: CounterUpdate[]): Promise<number> {
  let synced = 0;

  for (const { linkId, clicks } of updates) {
    try {
      await prisma.link.update({
        where: { id: linkId },
        data: {
          clicks: { increment: clicks },
          lastClicked: new Date(),
        },
      });
      synced++;
    } catch {
      // Link may have been deleted; skip silently
    }
  }

  return synced;
}

/**
 * GET /api/cron/sync-click-counters
 *
 * Cron job that syncs click counters from cache to MongoDB.
 * Scans for `link:clicks:*` keys, reads and deletes each counter,
 * then batch-updates the Link model's clicks and lastClicked fields.
 */
async function handler(_request: NextRequest): Promise<NextResponse> {
  try {
    const updates = await scanClickCounters();

    if (updates.length === 0) {
      return NextResponse.json({
        success: true,
        data: { synced: 0, total: 0 },
      });
    }

    const synced = await syncCountersToDatabase(updates);

    return NextResponse.json({
      success: true,
      data: { synced, total: updates.length },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withCronCheck(handler);
