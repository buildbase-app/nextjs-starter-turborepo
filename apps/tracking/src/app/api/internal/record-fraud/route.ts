import { NextRequest, NextResponse } from "next/server";
import { createFraudEvent } from "@cms/database";

/**
 * POST /api/internal/record-fraud - Record a fraud event
 * Internal endpoint called from middleware/edge functions to record fraud
 *
 * Body: {
 *   linkId: string;
 *   workspaceId: string;
 *   type: string;
 *   ip?: string;
 *   userAgent?: string;
 *   referer?: string;
 *   country?: string;
 *   reason: string;
 *   metadata?: Record<string, any>;
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // Verify internal secret
    const internalSecret = request.headers.get("x-internal-secret");
    const expectedSecret = process.env.INTERNAL_API_SECRET;
    if (!expectedSecret || internalSecret !== expectedSecret) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { linkId, workspaceId, type, ip, userAgent, referer, country, reason, metadata } = body;

    if (!linkId || !workspaceId || !type || !reason) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    // Record fraud event
    await createFraudEvent({
      linkId,
      workspaceId,
      type,
      ip,
      userAgent,
      referer,
      country,
      reason,
      metadata,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Fraud] Failed to record fraud event:", error);
    return NextResponse.json({ success: false, message: "Failed to record fraud event" }, { status: 500 });
  }
}
