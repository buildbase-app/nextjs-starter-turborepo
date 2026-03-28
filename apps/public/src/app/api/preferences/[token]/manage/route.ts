import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getUnsubscribeService } from "@cms/email";
import type { EmailPreferences } from "@cms/email";

type RouteContext = { params: Promise<{ token: string }> };

/**
 * GET /api/preferences/[token]/manage
 * Returns current email preferences for the given token
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { token } = await context.params;

    const unsubscribeService = getUnsubscribeService(prisma);
    const prefs = await unsubscribeService.getPreferencesByToken(token);

    if (!prefs) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired token" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        preferences: {
          marketing: prefs.marketing,
          transactional: prefs.transactional,
          newsletter: prefs.newsletter,
          notifications: prefs.notifications,
          unsubscribedAll: prefs.unsubscribedAll,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Preferences Manage GET] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to retrieve preferences" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/preferences/[token]/manage
 * Updates email preferences for the given token
 * Body: Partial<EmailPreferences>
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { token } = await context.params;

    const unsubscribeService = getUnsubscribeService(prisma);
    const existing = await unsubscribeService.getPreferencesByToken(token);

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired token" },
        { status: 404 }
      );
    }

    const body: Partial<EmailPreferences> = await request.json();

    // Only allow updating known preference fields
    const allowed: Array<keyof Omit<EmailPreferences, "unsubscribedAll">> = [
      "marketing",
      "transactional",
      "newsletter",
      "notifications",
    ];
    const updates: Partial<EmailPreferences> = {};
    for (const key of allowed) {
      if (key in body && typeof body[key] === "boolean") {
        updates[key] = body[key];
      }
    }

    // If all categories are being opted out, set unsubscribedAll
    if (
      updates.marketing === false &&
      updates.newsletter === false &&
      updates.notifications === false &&
      (updates.transactional === false || existing.transactional === false)
    ) {
      updates.unsubscribedAll = true;
    } else if (Object.values(updates).some(v => v === true)) {
      // Re-subscribing to at least one category clears unsubscribedAll
      updates.unsubscribedAll = false;
    }

    const updated = await unsubscribeService.updatePreferences(token, updates);

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Failed to update preferences" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, preferences: updated },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Preferences Manage POST] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update preferences" },
      { status: 500 }
    );
  }
}
