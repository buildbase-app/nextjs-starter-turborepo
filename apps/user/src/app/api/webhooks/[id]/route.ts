import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getWebhookById, updateWebhook, deleteWebhook } from "@cms/database";
import { updateWebhookSchema } from "@/lib/validations/webhook";
import { invalidateWorkspaceWebhookCache } from "@/lib/webhooks/cache";

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const data = await getWebhookById(id, authenticatedUser.workspaceId);
    if (!data) {
      return NextResponse.json({ success: false, message: "Webhook not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get webhook";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = updateWebhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    // Get existing webhook to know which triggers to invalidate
    const existing = await getWebhookById(id, authenticatedUser.workspaceId);
    if (!existing) {
      return NextResponse.json({ success: false, message: "Webhook not found" }, { status: 404 });
    }

    const data = await updateWebhook(id, authenticatedUser.workspaceId, parsed.data as Record<string, unknown>);

    // Invalidate cache for old triggers and new triggers (if changed)
    const workspaceId = authenticatedUser.workspaceId;
    if (workspaceId) {
      const oldTriggers = existing.triggers || [];
      const newTriggers = (parsed.data.triggers as string[] | undefined) || oldTriggers;
      const allTriggers = [...new Set([...oldTriggers, ...newTriggers])];

      await Promise.allSettled(allTriggers.map(trigger => invalidateWorkspaceWebhookCache(workspaceId, trigger)));
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update webhook";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    // Get webhook first to know which triggers to invalidate
    const existing = await getWebhookById(id, authenticatedUser.workspaceId);
    if (!existing) {
      return NextResponse.json({ success: false, message: "Webhook not found" }, { status: 404 });
    }

    await deleteWebhook(id, authenticatedUser.workspaceId);

    // Invalidate cache for all triggers this webhook subscribed to
    const workspaceId = authenticatedUser.workspaceId;
    if (workspaceId) {
      const triggers = existing.triggers || [];
      await Promise.allSettled(triggers.map(trigger => invalidateWorkspaceWebhookCache(workspaceId, trigger)));
    }

    return NextResponse.json({ success: true, message: "Webhook deleted" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete webhook";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN]);
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
