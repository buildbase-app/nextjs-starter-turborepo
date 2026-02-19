import { NextRequest, NextResponse } from "next/server";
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

interface CachedDomainDeepLink {
  appleAppSiteAssociation: unknown | null;
  assetLinks: unknown | null;
}

export async function resolveWellKnown(request: NextRequest, path: string): Promise<NextResponse> {
  const domain = request.headers.get("host")?.split(":")[0] || "";

  // Try Redis cache first
  const redisClient = getRedis();
  const cacheKey = `domain:deeplink:${domain}`;
  let deepLinkData: CachedDomainDeepLink | null = null;

  if (redisClient) {
    try {
      deepLinkData = await redisClient.get<CachedDomainDeepLink>(cacheKey);
    } catch {
      // Redis failure is non-fatal
    }
  }

  // If not cached, fetch from DB
  if (!deepLinkData) {
    try {
      const { getDomainBySlug } = await import("@cms/database");
      const domainRecord = await getDomainBySlug(domain);
      if (!domainRecord) {
        return NextResponse.json({ error: "Domain not found" }, { status: 404 });
      }

      deepLinkData = {
        appleAppSiteAssociation: domainRecord.appleAppSiteAssociation ?? null,
        assetLinks: domainRecord.assetLinks ?? null,
      };

      // Cache for 5 minutes
      if (redisClient) {
        redisClient.set(cacheKey, deepLinkData, { ex: 300 }).catch(() => {});
      }
    } catch {
      return NextResponse.json({ error: "Failed to resolve domain" }, { status: 500 });
    }
  }

  if (path === "apple-app-site-association") {
    if (!deepLinkData.appleAppSiteAssociation) {
      return NextResponse.json({ error: "Not configured" }, { status: 404 });
    }
    return NextResponse.json(deepLinkData.appleAppSiteAssociation, {
      headers: { "Content-Type": "application/json" },
    });
  }

  if (path === "assetlinks.json") {
    if (!deepLinkData.assetLinks) {
      return NextResponse.json({ error: "Not configured" }, { status: 404 });
    }
    return NextResponse.json(deepLinkData.assetLinks, {
      headers: { "Content-Type": "application/json" },
    });
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
