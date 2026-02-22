/**
 * Webhook caching utility
 * Caches webhook configurations to reduce database queries
 */

import { defaultCacheService } from "@cms/cache/factory";

export interface CachedWebhook {
  id: string;
  url: string;
  secret: string;
  triggers: string[];
  disabledAt: string | null;
  receiver: string | null;
}

const WEBHOOK_CACHE_KEY_PREFIX = "webhook";
const WEBHOOK_CACHE_TTL = 300; // 5 minutes

/**
 * Create cache key for a webhook
 */
function createCacheKey(webhookId: string): string {
  return `${WEBHOOK_CACHE_KEY_PREFIX}:${webhookId}`;
}

/**
 * Create cache key for workspace webhooks by trigger
 */
function createWorkspaceTriggerKey(workspaceId: string, trigger: string): string {
  return `${WEBHOOK_CACHE_KEY_PREFIX}:workspace:${workspaceId}:trigger:${trigger}`;
}

/**
 * Cache a single webhook
 */
export async function cacheWebhook(webhook: CachedWebhook): Promise<void> {
  try {
    await defaultCacheService.set(createCacheKey(webhook.id), webhook, {
      ttl: WEBHOOK_CACHE_TTL,
    });
  } catch (error) {
    // Cache failure is non-fatal
    console.warn("Failed to cache webhook:", error);
  }
}

/**
 * Cache multiple webhooks
 */
export async function cacheWebhooks(webhooks: CachedWebhook[]): Promise<void> {
  if (webhooks.length === 0) return;

  try {
    await Promise.allSettled(
      webhooks.map(webhook =>
        defaultCacheService.set(createCacheKey(webhook.id), webhook, {
          ttl: WEBHOOK_CACHE_TTL,
        })
      )
    );
  } catch (error) {
    // Cache failure is non-fatal
    console.warn("Failed to cache webhooks:", error);
  }
}

/**
 * Get a cached webhook
 */
export async function getCachedWebhook(webhookId: string): Promise<CachedWebhook | null> {
  try {
    const result = await defaultCacheService.get<CachedWebhook>(createCacheKey(webhookId));
    return result.data;
  } catch {
    return null;
  }
}

/**
 * Cache webhooks for a workspace and trigger combination
 */
export async function cacheWorkspaceWebhooks(
  workspaceId: string,
  trigger: string,
  webhooks: CachedWebhook[]
): Promise<void> {
  try {
    await defaultCacheService.set(createWorkspaceTriggerKey(workspaceId, trigger), webhooks, {
      ttl: WEBHOOK_CACHE_TTL,
    });
  } catch (error) {
    // Cache failure is non-fatal
    console.warn("Failed to cache workspace webhooks:", error);
  }
}

/**
 * Get cached webhooks for a workspace and trigger
 */
export async function getCachedWorkspaceWebhooks(
  workspaceId: string,
  trigger: string
): Promise<CachedWebhook[] | null> {
  try {
    const result = await defaultCacheService.get<CachedWebhook[]>(createWorkspaceTriggerKey(workspaceId, trigger));
    return result.data;
  } catch {
    return null;
  }
}

/**
 * Invalidate webhook cache
 */
export async function invalidateWebhookCache(webhookId: string): Promise<void> {
  try {
    await defaultCacheService.delete(createCacheKey(webhookId));
  } catch (error) {
    // Cache failure is non-fatal
    console.warn("Failed to invalidate webhook cache:", error);
  }
}

/**
 * Invalidate all workspace webhook caches for a trigger
 */
export async function invalidateWorkspaceWebhookCache(workspaceId: string, trigger: string): Promise<void> {
  try {
    await defaultCacheService.delete(createWorkspaceTriggerKey(workspaceId, trigger));
  } catch (error) {
    // Cache failure is non-fatal
    console.warn("Failed to invalidate workspace webhook cache:", error);
  }
}
