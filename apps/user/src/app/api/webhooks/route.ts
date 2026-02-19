import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listWebhooks, createWebhook } from "@cms/database";
import crypto from "crypto";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";
import { RATE_LIMIT_CONFIGS } from "@cms/cache/factory";

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const data = await listWebhooks(authenticatedUser.workspaceId);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list webhooks";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const body = await request.json();
    const { name, url, triggers } = body;

    if (!name || !url || !triggers || !Array.isArray(triggers) || triggers.length === 0) {
      return NextResponse.json({ success: false, message: "name, url, and triggers are required" }, { status: 400 });
    }

    const secret = crypto.randomBytes(32).toString("hex");

    const data = await createWebhook({
      name,
      url,
      secret,
      triggers,
      workspaceId: authenticatedUser.workspaceId,
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create webhook";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN]);
const rateLimitedPOST = (request: NextRequest, ...args: any[]) =>
  applyRateLimit(request, handlePOST, { config: RATE_LIMIT_CONFIGS.STRICT }, ...args);
export const POST = withPermissionCheck(rateLimitedPOST, [WORKSPACE_ROLES.ADMIN]);
