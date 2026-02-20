import { NextRequest, NextResponse } from "next/server";
import { recordClick } from "@cms/database/click-event";

/**
 * Internal API route for Edge Runtime to record click events
 * This route runs in Node.js runtime and can use Prisma
 */
export async function POST(request: NextRequest) {
  try {
    // Verify this is an internal request (optional security check)
    const internalSecret = request.headers.get("x-internal-secret");
    if (internalSecret !== process.env.INTERNAL_API_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.linkId || !body.workspaceId || !body.identityHash) {
      return NextResponse.json(
        { error: "Missing required fields: linkId, workspaceId, identityHash" },
        { status: 400 }
      );
    }

    // Record the click event
    const clickEvent = await recordClick({
      linkId: body.linkId,
      clickId: body.clickId ?? null,
      workspaceId: body.workspaceId,
      identityHash: body.identityHash,
      country: body.country || "Unknown",
      region: body.region || "Unknown",
      city: body.city || "Unknown",
      device: body.device || "Desktop",
      browser: body.browser || "Unknown",
      os: body.os || "Unknown",
      referer: body.referer || "(direct)",
      refererUrl: body.refererUrl || "(direct)",
      trigger: body.trigger || "link",
      variantUrl: body.variantUrl || null,
      isBot: body.isBot || false,
      continent: body.continent || null,
      latitude: body.latitude || null,
      longitude: body.longitude || null,
      browserVersion: body.browserVersion || null,
      osVersion: body.osVersion || null,
      deviceVendor: body.deviceVendor || null,
      deviceModel: body.deviceModel || null,
      vercelRegion: body.vercelRegion || null,
    });

    return NextResponse.json({ success: true, clickEvent }, { status: 200 });
  } catch (error) {
    console.error("Error in record-click API route:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
