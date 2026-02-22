import { NextRequest, NextResponse } from "next/server";
import { dispatchWebhook } from "@/lib/webhooks/dispatch";

/**
 * POST /api/internal/webhook-trigger
 * Internal endpoint for async webhook triggering via QStash.
 * Secured by verifying the x-internal-secret header.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const secret = request.headers.get("x-internal-secret");
    const expectedSecret = process.env.INTERNAL_API_SECRET;
    if (!expectedSecret || secret !== expectedSecret) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { trigger, workspaceId, payload } = body;

    if (!trigger || !workspaceId) {
      return NextResponse.json({ success: false, message: "trigger and workspaceId are required" }, { status: 400 });
    }

    await dispatchWebhook(trigger, workspaceId, payload || {});

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to dispatch webhook";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
