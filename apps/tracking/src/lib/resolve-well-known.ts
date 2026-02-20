import { NextRequest, NextResponse } from "next/server";
import { defaultCacheService } from "@cms/cache/factory";

interface CachedDomainDeepLink {
  appleAppSiteAssociation: unknown | null;
  assetLinks: unknown | null;
  deepviewData: unknown | null;
}

export async function resolveWellKnown(request: NextRequest, path: string): Promise<NextResponse> {
  const domain = request.headers.get("host")?.split(":")[0] || "";

  // Try cache first
  const cacheKey = `domain:deeplink:${domain}`;
  let deepLinkData: CachedDomainDeepLink | null = null;

  try {
    const result = await defaultCacheService.get<CachedDomainDeepLink>(cacheKey);
    deepLinkData = result.data;
  } catch {
    // Cache failure is non-fatal
  }

  // If not cached, fetch from DB via internal API route (Edge-compatible)
  if (!deepLinkData) {
    try {
      // Use Edge-compatible database access that calls internal API routes
      const { getDomainBySlugEdge } = await import("./edge-db");
      const domainRecord = await getDomainBySlugEdge(request, domain);
      if (!domainRecord) {
        return NextResponse.json({ error: "Domain not found" }, { status: 404 });
      }

      deepLinkData = {
        appleAppSiteAssociation: domainRecord.appleAppSiteAssociation ?? null,
        assetLinks: domainRecord.assetLinks ?? null,
        deepviewData: domainRecord.deepviewData ?? null,
      };

      // Cache for 5 minutes
      defaultCacheService.set(cacheKey, deepLinkData, { ttl: 300 }).catch(() => {});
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

  // Deepview data (custom deep link interstitial page data)
  if (path === "deepview") {
    if (!deepLinkData.deepviewData) {
      return NextResponse.json({ error: "Not configured" }, { status: 404 });
    }
    return NextResponse.json(deepLinkData.deepviewData, {
      headers: { "Content-Type": "application/json" },
    });
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
