import { defaultCacheService } from "@cms/cache/factory";

/**
 * Invalidate a single link's cache.
 * Fire-and-forget — cache invalidation failure is non-fatal.
 */
export async function invalidateLinkCache(domain: string, key: string): Promise<void> {
  const normalizedKey = key.toLowerCase();
  const cacheKey = `link:${domain}:${normalizedKey}`;
  try {
    await defaultCacheService.delete(cacheKey);
  } catch {
    // Cache invalidation failure is non-fatal
  }
}

/**
 * Invalidate multiple links' cache using batch delete.
 * Fire-and-forget — cache invalidation failure is non-fatal.
 */
export async function invalidateLinkCacheMany(links: ReadonlyArray<{ domain: string; key: string }>): Promise<void> {
  if (links.length === 0) return;

  try {
    const keys = links.map(link => {
      const normalizedKey = link.key.toLowerCase();
      return `link:${link.domain}:${normalizedKey}`;
    });
    await defaultCacheService.deleteMany(keys);
  } catch {
    // Cache invalidation failure is non-fatal
  }
}
