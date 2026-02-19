import { NextRequest, NextResponse } from "next/server";
import { withCronCheck } from "@cms/api-helpers/middleware/with-cron-check";
import { prisma } from "@cms/database";
import { Redis } from "@upstash/redis";

const SCAN_BATCH_SIZE = 100;
const KEY_PREFIX = "link:clicks:";

interface CounterUpdate {
  linkId: string;
  clicks: number;
}

/**
 * Scan Redis for all link click counter keys and collect them
 */
async function scanClickCounters(redis: Redis): Promise<CounterUpdate[]> {
  const updates: CounterUpdate[] = [];
  let cursor = 0;

  do {
    const [nextCursor, keys] = await redis.scan(cursor, {
      match: `${KEY_PREFIX}*`,
      count: SCAN_BATCH_SIZE,
    });
    cursor = Number(nextCursor);

    for (const key of keys) {
      const linkId = key.replace(KEY_PREFIX, "");
      const clicks = await redis.getdel<number>(key);
      if (clicks && clicks > 0) {
        updates.push({ linkId, clicks });
      }
    }
  } while (cursor !== 0);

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
 * Cron job that syncs click counters from Redis to MongoDB.
 * Scans for `link:clicks:*` keys, atomically reads and deletes each counter,
 * then batch-updates the Link model's clicks and lastClicked fields.
 */
async function handler(_request: NextRequest): Promise<NextResponse> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return NextResponse.json({ success: false, message: "Redis not configured" }, { status: 500 });
  }

  const redis = new Redis({ url, token });

  try {
    const updates = await scanClickCounters(redis);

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
