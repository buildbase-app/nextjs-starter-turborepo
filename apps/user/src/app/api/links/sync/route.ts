import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { syncLinks } from "@cms/database";
import { invalidateLinkCache } from "@/lib/cache/link-cache";

/**
 * POST /api/links/sync - Sync publicly created links to user's workspace
 *
 * Body: { links: Array<{ domain: string; key: string }> }
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "No workspace or user selected" }, { status: 400 });
    }

    const { workspaceId, userId } = authenticatedUser;
    const body = await request.json();
    const { links } = body;

    if (!Array.isArray(links)) {
      return NextResponse.json({ success: false, message: "links must be an array" }, { status: 400 });
    }

    if (links.length === 0) {
      return NextResponse.json({ success: true, data: { syncedCount: 0, syncedLinks: [], errors: [] } });
    }

    // Validate links array structure
    for (const link of links) {
      if (!link.domain || !link.key) {
        return NextResponse.json({ success: false, message: "Each link must have domain and key" }, { status: 400 });
      }
    }

    // Sync links
    const result = await syncLinks({
      links,
      userId,
      workspaceId,
    });

    // Invalidate cache for synced links
    result.syncedLinks.forEach(link => {
      invalidateLinkCache(link.domain, link.key).catch(() => {});
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to sync links";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// POST: Allow admins and editors to sync links
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
