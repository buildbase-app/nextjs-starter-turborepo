import { Redis } from "@upstash/redis";

let redis: Redis | null = null;

function getRedis(): Redis | null {
  if (redis) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  redis = new Redis({ url, token });
  return redis;
}

/**
 * Invalidate a single link's Redis cache.
 * Fire-and-forget — cache invalidation failure is non-fatal.
 */
export async function invalidateLinkCache(domain: string, key: string): Promise<void> {
  const redisClient = getRedis();
  if (!redisClient) return;

  const normalizedKey = key.toLowerCase();
  const cacheKey = `link:${domain}:${normalizedKey}`;
  try {
    await redisClient.del(cacheKey);
  } catch {
    // Cache invalidation failure is non-fatal
  }
}

/**
 * Invalidate multiple links' Redis cache using pipeline.
 * Fire-and-forget — cache invalidation failure is non-fatal.
 */
export async function invalidateLinkCacheMany(links: ReadonlyArray<{ domain: string; key: string }>): Promise<void> {
  const redisClient = getRedis();
  if (!redisClient || links.length === 0) return;

  try {
    const pipeline = redisClient.pipeline();
    for (const link of links) {
      const normalizedKey = link.key.toLowerCase();
      pipeline.del(`link:${link.domain}:${normalizedKey}`);
    }
    await pipeline.exec();
  } catch {
    // Cache invalidation failure is non-fatal
  }
}
