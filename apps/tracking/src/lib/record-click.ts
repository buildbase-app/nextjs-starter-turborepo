import { NextRequest, userAgent } from "next/server";
import { recordClick } from "@cms/database";
import { generateIdentityHash } from "@cms/shortlink";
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

  // Check Redis dedup (1 hour window per link + identity)
  const redisClient = getRedis();
  if (redisClient) {
    const dedupKey = `click:dedup:${linkId}:${identityHash}`;
    try {
      const exists = await redisClient.get(dedupKey);
      if (exists) return; // Already clicked within dedup window
      await redisClient.set(dedupKey, "1", { ex: 3600 });
    } catch {
      // Redis failure is non-fatal, proceed with recording
    }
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

  // Record click event in MongoDB
  await recordClick({
    linkId,
    clickId: params.clickId,
    workspaceId,
    identityHash,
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
    isBot: false,
  });

  // Increment click counter in Redis
  if (redisClient) {
    const counterKey = `link:clicks:${linkId}`;
    redisClient.incr(counterKey).catch(() => {});
  }
}
