import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkById, updateLink, deleteLink } from "@cms/database";
import { updateLinkSchema } from "@/lib/validations/link";
import { invalidateLinkCache } from "@/lib/cache/link-cache";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/links/[id] - Get link details
 */
async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    // Get link using service
    const link = await getLinkById(id, workspaceId);

    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: link,
    });
  } catch (error) {
    console.error("Error getting link:", error);
    return NextResponse.json({ success: false, message: "Failed to get link" }, { status: 500 });
  }
}

/**
 * PATCH /api/links/[id] - Update link
 */
async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    // Verify link exists and belongs to workspace
    const existingLink = await getLinkById(id, workspaceId);
    if (!existingLink) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateLinkSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    // Update link using service
    const { expiresAt: expiresAtStr, domain: _domain, ...updateData } = parsed.data;
    const link = await updateLink(id, workspaceId, {
      ...updateData,
      expiresAt: expiresAtStr ? new Date(expiresAtStr) : expiresAtStr === null ? null : undefined,
    });

    // Dispatch webhook
    import("@/lib/webhooks/dispatch").then(({ dispatchWebhook }) => {
      dispatchWebhook("link.updated", workspaceId, { link }).catch(() => {});
    });

    // Invalidate cache for old key
    invalidateLinkCache(existingLink.domain, existingLink.key).catch(() => {});
    // If key changed, invalidate new key too
    if (parsed.data.key && parsed.data.key !== existingLink.key) {
      invalidateLinkCache(existingLink.domain, parsed.data.key).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      data: link,
    });
  } catch (error) {
    console.error("Error updating link:", error);
    const message = error instanceof Error ? error.message : "Failed to update link";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * DELETE /api/links/[id] - Delete link
 */
async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    // Verify link exists and belongs to workspace
    const existingLink = await getLinkById(id, workspaceId);
    if (!existingLink) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    // Delete link using service
    await deleteLink(id, workspaceId);

    // Dispatch webhook
    import("@/lib/webhooks/dispatch").then(({ dispatchWebhook }) => {
      dispatchWebhook("link.deleted", workspaceId, { id, domain: existingLink.domain, key: existingLink.key }).catch(
        () => {}
      );
    });

    // Invalidate cache
    invalidateLinkCache(existingLink.domain, existingLink.key).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Link deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting link:", error);
    return NextResponse.json({ success: false, message: "Failed to delete link" }, { status: 500 });
  }
}

// GET: Allow all workspace members to view links
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// PATCH: Allow admins and editors to update links
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);

// DELETE: Allow admins and editors to delete links
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
