import { NextRequest, NextResponse } from "next/server";
import { getLinkByDomainKey } from "@cms/database";

/**
 * GET /api/links/info?domain=...&key=...
 * Public endpoint: get basic link info (no auth required, returns limited data)
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get("domain") || "mtiny.link";
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json({ success: false, message: "key parameter is required" }, { status: 400 });
    }

    const link = await getLinkByDomainKey(domain, key);
    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    // Return limited public info
    return NextResponse.json({
      success: true,
      data: {
        id: link.id,
        domain: link.domain,
        key: link.key,
        url: link.url,
        shortLink: link.shortLink,
        title: link.title,
        description: link.description,
        image: link.image,
        createdAt: link.createdAt,
        clicks: link.clicks,
        ...(link.expiresAt ? { expiresAt: link.expiresAt } : {}),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get link info";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
