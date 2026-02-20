import { NextRequest } from "next/server";

/**
 * Edge-compatible database access functions
 * These functions use fetch to call internal API routes that run in Node.js runtime
 * This allows middleware (Edge Runtime) to access database without bundling Prisma
 */

const INTERNAL_API_SECRET = process.env.INTERNAL_API_SECRET || "";

/**
 * Get the base URL for internal API routes
 * In production, this should be the same origin
 * In development, we can use the request URL
 */
function getInternalApiUrl(request: NextRequest): string {
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

/**
 * Get link by domain and key via internal API route
 */
export async function getLinkByDomainKeyEdge(request: NextRequest, domain: string, key: string) {
  const baseUrl = getInternalApiUrl(request);
  const url = new URL("/api/internal/get-link", baseUrl);
  url.searchParams.set("domain", domain);
  url.searchParams.set("key", key);

  const response = await fetch(url.toString(), {
    headers: {
      "x-internal-secret": INTERNAL_API_SECRET,
    },
    // Use cache to avoid duplicate requests
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch link: ${response.statusText}`);
  }

  const data = await response.json();
  return data.link;
}

/**
 * Get domain by slug via internal API route
 */
export async function getDomainBySlugEdge(request: NextRequest, slug: string) {
  const baseUrl = getInternalApiUrl(request);
  const url = new URL("/api/internal/get-domain", baseUrl);
  url.searchParams.set("slug", slug);

  const response = await fetch(url.toString(), {
    headers: {
      "x-internal-secret": INTERNAL_API_SECRET,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch domain: ${response.statusText}`);
  }

  const data = await response.json();
  return data.domain;
}

/**
 * Record click event via internal API route
 */
export async function recordClickEdge(
  request: NextRequest,
  clickData: {
    linkId: string;
    clickId?: string | null;
    workspaceId: string;
    identityHash: string;
    country: string;
    region: string;
    city: string;
    device: string;
    browser: string;
    os: string;
    referer: string;
    refererUrl: string;
    trigger: "link" | "qr";
    variantUrl?: string | null;
    isBot: boolean;
    continent?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    browserVersion?: string | null;
    osVersion?: string | null;
    deviceVendor?: string | null;
    deviceModel?: string | null;
    vercelRegion?: string | null;
  }
): Promise<void> {
  const baseUrl = getInternalApiUrl(request);
  const url = new URL("/api/internal/record-click", baseUrl);

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: {
      "x-internal-secret": INTERNAL_API_SECRET,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(clickData),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to record click: ${response.statusText}`);
  }

  // Don't wait for response body, fire-and-forget
  await response.json().catch(() => {});
}
