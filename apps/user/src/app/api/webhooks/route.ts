import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listWebhooks, createWebhook } from "@cms/database";
import crypto from "crypto";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";
import { RATE_LIMIT_CONFIGS } from "@cms/cache/factory";
import { createWebhookSchema } from "@/lib/validations/webhook";
import { invalidateWorkspaceWebhookCache } from "@/lib/webhooks/cache";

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
    const parsed = createWebhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const secret = crypto.randomBytes(32).toString("hex");

    const data = await createWebhook({
      name: parsed.data.name,
      url: parsed.data.url,
      secret,
      triggers: parsed.data.triggers as string[],
      workspaceId: authenticatedUser.workspaceId,
    });

    // Invalidate cache for all triggers this webhook subscribes to
    const workspaceId = authenticatedUser.workspaceId;
    if (workspaceId) {
      await Promise.allSettled(
        (parsed.data.triggers as string[]).map(trigger => invalidateWorkspaceWebhookCache(workspaceId, trigger))
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create webhook";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN]);
const rateLimitedPOST = async (request: NextRequest, ...args: any[]): Promise<NextResponse> => {
  const response = await applyRateLimit(request, handlePOST, { config: RATE_LIMIT_CONFIGS.STRICT }, ...args);
  return response as NextResponse;
};
export const POST = withPermissionCheck(rateLimitedPOST, [WORKSPACE_ROLES.ADMIN]);
