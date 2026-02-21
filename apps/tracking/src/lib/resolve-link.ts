import { NextRequest, NextResponse } from "next/server";
import { ROOT_LINK_KEY } from "@cms/database/constants";
import {
  detectBot,
  detectQr,
  detectDevice,
  buildTargetUrl,
  selectVariant,
  generateIdentityHash,
  isCustomScheme,
  detectFraud,
  escapeHtml,
} from "@cms/shortlink";
import type { TestVariant } from "@cms/shortlink";
import { recordClickEvent } from "./record-click";
import { defaultCacheService } from "@cms/cache/factory";

interface CachedLink {
  id: string;
  domain: string;
  key: string;
  url: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  expiresAt: string | null;
  expiredUrl: string | null;
  proxy: boolean;
  title: string | null;
  description: string | null;
  image: string | null;
  password: string | null;
  ios: string | null;
  android: string | null;
  geo: Record<string, string> | null;
  testVariants: TestVariant[] | null;
  testStartedAt: string | null;
  testCompletedAt: string | null;
  rewrite: boolean;
  archived: boolean;
  disabledAt: string | null;
  doIndex: boolean;
  video: string | null;
  workspaceId: string;
}

export async function resolveLink(request: NextRequest, key: string): Promise<NextResponse> {
  const domain = request.headers.get("host")?.split(":")[0] || "mtiny.link";

  // 0. Validate domain is known (default domain bypasses check for zero overhead)
  const DEFAULT_DOMAIN = "mtiny.link";
  let domainNotFoundUrl: string | null = null;
  let domainCaseSensitive = false;
  let domainBanned = false;

  interface CachedDomainInfo {
    valid: boolean;
    caseSensitive: boolean;
    notFoundUrl: string | null;
    banned: boolean;
  }

  if (domain !== DEFAULT_DOMAIN) {
    let domainValid = false;
    const domainCacheKey = `domain:info:${domain}`;

    // Check cache first
    try {
      const result = await defaultCacheService.get<CachedDomainInfo>(domainCacheKey);
      if (result.data && result.data.valid) {
        domainValid = true;
        domainCaseSensitive = result.data.caseSensitive;
        domainNotFoundUrl = result.data.notFoundUrl;
        domainBanned = result.data.banned ?? false;
      }
    } catch {
      // Cache failure is non-fatal
    }

    // If not cached, check DB
    if (!domainValid) {
      try {
        // Use Edge-compatible database access that calls internal API routes
        const { getDomainBySlugEdge } = await import("./edge-db");
        const domainRecord = await getDomainBySlugEdge(request, domain);
        if (!domainRecord || !domainRecord.verified) {
          return NextResponse.redirect(new URL("/", request.url), { status: 302 });
        }
        domainNotFoundUrl = domainRecord.notFoundUrl ?? null;
        domainCaseSensitive = domainRecord.caseSensitive ?? false;
        domainBanned = false;
        // Cache valid domain info (TTL: 5 minutes)
        const domainInfo: CachedDomainInfo = {
          valid: true,
          caseSensitive: domainCaseSensitive,
          notFoundUrl: domainNotFoundUrl,
          banned: domainBanned,
        };
        defaultCacheService.set(domainCacheKey, domainInfo, { ttl: 300 }).catch(() => {});
      } catch {
        // If DB check fails, still try to resolve the link (graceful degradation)
      }
    }
  }

  // 0.5. Check if workspace is banned
  if (domainBanned) {
    return new NextResponse("This workspace has been banned", { status: 403 });
  }

  // Normalize key based on domain case sensitivity setting
  const normalizedKey = domainCaseSensitive ? key : key.toLowerCase();

  // 1. Try cache (CacheService has built-in LRU fallback)
  let linkData: CachedLink | null = null;
  const cacheKey = `link:${domain}:${normalizedKey}`;

  try {
    const result = await defaultCacheService.get<CachedLink>(cacheKey);
    linkData = result.data;
  } catch {
    // Cache failure is non-fatal, fall through to DB
  }

  // 2. If not cached, query MongoDB
  if (!linkData) {
    try {
      // Use Edge-compatible database access that calls internal API routes
      // This avoids bundling Prisma for Edge Runtime
      const { getLinkByDomainKeyEdge } = await import("./edge-db");
      const link = await getLinkByDomainKeyEdge(request, domain, normalizedKey);
      if (!link) {
        // For _root key: use domain's notFoundUrl or show default page (avoid redirect loop)
        if (normalizedKey === ROOT_LINK_KEY) {
          if (domainNotFoundUrl) {
            return NextResponse.redirect(domainNotFoundUrl, { status: 301 });
          }
          return NextResponse.next();
        }
        return NextResponse.redirect(new URL("/", request.url), { status: 302 });
      }

      linkData = {
        id: link.id,
        domain: link.domain,
        key: link.key,
        url: link.url,
        utmSource: link.utmSource,
        utmMedium: link.utmMedium,
        utmCampaign: link.utmCampaign,
        utmTerm: link.utmTerm,
        utmContent: link.utmContent,
        expiresAt: link.expiresAt,
        expiredUrl: link.expiredUrl ?? null,
        proxy: link.proxy ?? false,
        title: link.title ?? null,
        description: link.description ?? null,
        image: link.image ?? null,
        password: link.password ?? null,
        ios: link.ios ?? null,
        android: link.android ?? null,
        geo: link.geo ?? null,
        testVariants: (link.testVariants as TestVariant[]) ?? null,
        testStartedAt: link.testStartedAt ?? null,
        testCompletedAt: link.testCompletedAt ?? null,
        rewrite: link.rewrite ?? false,
        archived: link.archived,
        disabledAt: link.disabledAt ?? null,
        doIndex: link.doIndex ?? false,
        video: link.video ?? null,
        workspaceId: (link as unknown as { workspaceId: string }).workspaceId,
      };

      // Cache in CacheService (1 hour TTL)
      defaultCacheService.set(cacheKey, linkData, { ttl: 3600 }).catch(() => {});
    } catch {
      return NextResponse.redirect(new URL("/", request.url), { status: 302 });
    }
  }

  // 3. Check if archived
  if (linkData.archived) {
    return NextResponse.redirect(new URL("/", request.url), { status: 302 });
  }

  // 3.5. Check if disabled
  if (linkData.disabledAt) {
    return new NextResponse("This link has been disabled", { status: 404 });
  }

  // 4. Check expiration
  if (linkData.expiresAt && new Date(linkData.expiresAt) < new Date()) {
    if (linkData.expiredUrl) {
      return NextResponse.redirect(linkData.expiredUrl, { status: 302 });
    }
    return NextResponse.redirect(new URL("/", request.url), { status: 302 });
  }

  // 4.5. Check dub-no-track header and HEAD request
  const skipTracking = request.headers.get("dub-no-track") === "1" || request.method === "HEAD";

  // 4.6. OG proxy: serve HTML with meta tags to bots
  const userAgent = request.headers.get("user-agent") || "";
  const isBot = detectBot(userAgent);

  // 4.7. Fraud detection
  if (!isBot && !skipTracking) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const referer = request.headers.get("referer") || "(direct)";
    const fraudResult = detectFraud({ ip, userAgent, referer });
    if (fraudResult.isFraud && fraudResult.type && fraudResult.reason) {
      // Record fraud event via internal API route (non-blocking)
      // Use current request origin for internal API calls within the tracking app
      const trackingAppUrl = new URL(request.url).origin;
      const internalSecret = process.env.INTERNAL_API_SECRET;
      if (internalSecret) {
        const country = request.headers.get("x-vercel-ip-country") || undefined;
        fetch(`${trackingAppUrl}/api/internal/record-fraud`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-internal-secret": internalSecret },
          body: JSON.stringify({
            linkId: linkData.id,
            workspaceId: linkData.workspaceId,
            type: fraudResult.type,
            ip,
            userAgent,
            referer,
            country,
            reason: fraudResult.reason,
            metadata: { detectedAt: new Date().toISOString() },
          }),
        }).catch(() => {});
      }
    }
  }

  if (linkData.proxy && isBot) {
    const title = escapeHtml(linkData.title || "");
    const description = escapeHtml(linkData.description || "");
    const html = [
      "<!DOCTYPE html><html><head>",
      `<title>${title}</title>`,
      `<meta property="og:title" content="${title}" />`,
      `<meta property="og:description" content="${description}" />`,
      linkData.image ? `<meta property="og:image" content="${escapeHtml(linkData.image)}" />` : "",
      linkData.video ? `<meta property="og:video" content="${escapeHtml(linkData.video)}" />` : "",
      `<meta property="og:url" content="${escapeHtml(linkData.url)}" />`,
      `<meta name="robots" content="noindex" />`,
      "</head><body></body></html>",
    ].join("");
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  // 5. Check if password-protected
  if (linkData.password) {
    const passwordUrl = new URL("/password", request.url);
    passwordUrl.searchParams.set("domain", linkData.domain);
    passwordUrl.searchParams.set("key", linkData.key);
    return NextResponse.redirect(passwordUrl.toString(), { status: 302 });
  }

  // 6. Resolve target URL with geo/device targeting (priority: geo > device > default)
  let resolvedUrl = linkData.url;

  if (linkData.geo && typeof linkData.geo === "object") {
    const country = request.headers.get("x-vercel-ip-country");
    if (country && linkData.geo[country]) {
      resolvedUrl = linkData.geo[country]!;
    }
  }

  if (resolvedUrl === linkData.url) {
    const ua = request.headers.get("user-agent") || "";
    const device = detectDevice(ua);
    if (device === "ios" && linkData.ios) {
      resolvedUrl = linkData.ios;
    } else if (device === "android" && linkData.android) {
      resolvedUrl = linkData.android;
    }
  }

  // 6.5. A/B test variant selection (deterministic based on visitor identity)
  let variantUrl: string | undefined;

  if (
    linkData.testVariants &&
    linkData.testVariants.length > 0 &&
    linkData.testStartedAt &&
    !linkData.testCompletedAt
  ) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const identityHash = await generateIdentityHash(ip, userAgent);
    const variant = selectVariant(linkData.testVariants, identityHash);
    if (variant) {
      resolvedUrl = variant.url;
      variantUrl = variant.url;
    }
  }

  // Generate clickId for conversion tracking
  const clickId = crypto.randomUUID();

  // 7. Custom URI scheme: skip UTM params and redirect directly
  if (isCustomScheme(resolvedUrl)) {
    // Record click first (non-blocking)
    const isQr = detectQr(request.url);
    if (!isBot && !skipTracking) {
      recordClickEvent({
        linkId: linkData.id,
        workspaceId: linkData.workspaceId,
        request,
        trigger: isQr ? "qr" : "link",
        variantUrl,
        clickId,
      }).catch(() => {});
    }
    return NextResponse.redirect(resolvedUrl, { status: 302 });
  }

  // 8. Build target URL with UTM params
  const targetUrl = buildTargetUrl(resolvedUrl, {
    source: linkData.utmSource,
    medium: linkData.utmMedium,
    campaign: linkData.utmCampaign,
    term: linkData.utmTerm,
    content: linkData.utmContent,
  });

  // 9. Record click (non-blocking) — skip for bots, HEAD requests, and dub-no-track
  const isQr = detectQr(request.url);

  if (!isBot && !skipTracking) {
    recordClickEvent({
      linkId: linkData.id,
      workspaceId: linkData.workspaceId,
      request,
      trigger: isQr ? "qr" : "link",
      variantUrl,
      clickId,
    }).catch(() => {}); // Fire-and-forget
  }

  // 10. URL cloaking: serve destination in an iframe so the browser URL stays unchanged
  if (linkData.rewrite) {
    const cloakedUrl = new URL("/cloaked", request.url);
    cloakedUrl.searchParams.set("url", targetUrl);
    return NextResponse.rewrite(cloakedUrl);
  }

  // 11. Redirect to target URL (301 for root links, 302 for short links)
  const redirectStatus = normalizedKey === ROOT_LINK_KEY ? 301 : 302;
  const response = NextResponse.redirect(targetUrl, { status: redirectStatus });
  if (!linkData.doIndex) {
    response.headers.set("X-Robots-Tag", "noindex");
  }
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}
