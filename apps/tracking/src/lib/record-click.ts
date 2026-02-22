import { NextRequest, userAgent } from "next/server";
import { generateIdentityHash } from "@cms/shortlink";
import { defaultCacheService } from "@cms/cache/factory";

interface RecordClickParams {
  linkId: string;
  workspaceId: string;
  request: NextRequest;
  trigger: "link" | "qr";
  variantUrl?: string;
  clickId?: string;
}

export async function recordClickEvent(params: RecordClickParams): Promise<void> {
  const { linkId, workspaceId, request, trigger } = params;

  // Parse user agent
  const ua = userAgent({ headers: request.headers });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const uaString = request.headers.get("user-agent") || "";

  // Generate identity hash for dedup
  const identityHash = await generateIdentityHash(ip, uaString);

  // Check dedup (1 hour window per link + identity) using CacheService.setnx
  const dedupKey = `click:dedup:${linkId}:${identityHash}`;
  try {
    const isNew = await defaultCacheService.setnx(dedupKey, "1", { ttl: 3600 });
    if (!isNew) return; // Already clicked within dedup window
  } catch {
    // Cache failure is non-fatal, proceed with recording
  }

  // Extract geo data from Vercel/CDN headers
  const country = request.headers.get("x-vercel-ip-country") || "Unknown";
  const region = request.headers.get("x-vercel-ip-country-region") || "Unknown";
  const city = request.headers.get("x-vercel-ip-city") || "Unknown";

  // Extract referrer
  const referer = request.headers.get("referer");
  let refererHost = "(direct)";
  let refererUrl = "(direct)";
  if (referer) {
    try {
      refererHost = new URL(referer).hostname;
      refererUrl = referer;
    } catch {
      refererHost = referer;
      refererUrl = referer;
    }
  }

  // Extract extended device data
  const browserVersion = ua.browser.version || undefined;
  const osVersion = ua.os.version || undefined;
  const deviceVendor = ua.device.vendor || undefined;
  const deviceModel = ua.device.model || undefined;
  const vercelRegion = request.headers.get("x-vercel-id")?.split("::")[0] || undefined;

  // Generate clickId if not provided
  const clickId = params.clickId || `clk_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;

  // Cache clickId data for conversion tracking (1 day TTL)
  // This allows us to retrieve click data even if analytics haven't been processed yet
  const clickDataCache = {
    clickId,
    linkId,
    workspaceId,
    timestamp: new Date().toISOString(),
    country,
    region,
    city,
    device: ua.device.type || "Desktop",
    browser: ua.browser.name || "Unknown",
    os: ua.os.name || "Unknown",
    referer: refererHost,
    refererUrl,
    trigger,
    variantUrl: params.variantUrl,
  };

  try {
    await defaultCacheService.set(`clickIdCache:${clickId}`, clickDataCache, {
      ttl: 86400, // 24 hours
    });
  } catch {
    // Cache failure is non-fatal
  }

  // Record click event in MongoDB
  // Use Edge-compatible API route to avoid bundling Prisma for Edge Runtime
  // This function is called from both middleware (Edge Runtime) and API routes (Node.js runtime)
  // Using API route ensures it works in both contexts
  const { recordClickEdge } = await import("./edge-db");
  await recordClickEdge(request, {
    linkId,
    clickId,
    workspaceId,
    identityHash,
    country,
    region,
    city,
    device: ua.device.type || "Desktop",
    browser: ua.browser.name || "Unknown",
    os: ua.os.name || "Unknown",
    browserVersion,
    osVersion,
    deviceVendor,
    deviceModel,
    vercelRegion,
    referer: refererHost,
    refererUrl,
    trigger,
    variantUrl: params.variantUrl,
    isBot: false,
  });

  // Increment click counter in cache
  const counterKey = `link:clicks:${linkId}`;
  defaultCacheService.incr(counterKey).catch(() => {});

  // Dispatch link.clicked webhook via internal endpoint (non-blocking)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.USER_APP_URL;
  const internalSecret = process.env.INTERNAL_API_SECRET;
  if (appUrl && internalSecret) {
    fetch(`${appUrl}/api/internal/webhook-trigger`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-secret": internalSecret },
      body: JSON.stringify({
        trigger: "link.clicked",
        workspaceId,
        payload: { linkId, clickId, trigger, country, city, device: ua.device.type || "Desktop" },
      }),
    }).catch(() => {});
  }
}
