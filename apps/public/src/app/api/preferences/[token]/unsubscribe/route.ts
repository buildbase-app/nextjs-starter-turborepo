import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getUnsubscribeService } from "@cms/email";

type RouteContext = { params: Promise<{ token: string }> };

/**
 * GET /api/preferences/[token]/unsubscribe
 * One-click unsubscribe - processes unsubscribe and returns confirmation
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { token } = await context.params;

    const unsubscribeService = getUnsubscribeService(prisma);
    const prefs = await unsubscribeService.getPreferencesByToken(token);

    if (!prefs) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired unsubscribe token" },
        { status: 404 }
      );
    }

    const success = await unsubscribeService.unsubscribeAll(token);

    if (!success) {
      return NextResponse.json(
        { success: false, message: "Failed to process unsubscribe request" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "You have been successfully unsubscribed from all emails",
        email: prefs.email,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Preferences Unsubscribe] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to process unsubscribe request" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/preferences/[token]/unsubscribe
 * RFC 8058 List-Unsubscribe-Post one-click handler (called by email clients)
 */
export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const { token } = await context.params;

    const unsubscribeService = getUnsubscribeService(prisma);
    const prefs = await unsubscribeService.getPreferencesByToken(token);

    if (!prefs) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired unsubscribe token" },
        { status: 404 }
      );
    }

    const success = await unsubscribeService.unsubscribeAll(token);

    return NextResponse.json(
      { success, message: success ? "Unsubscribed successfully" : "Failed to unsubscribe" },
      { status: success ? 200 : 500 }
    );
  } catch (error) {
    console.error("[Preferences Unsubscribe POST] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to process unsubscribe request" },
      { status: 500 }
    );
  }
}
