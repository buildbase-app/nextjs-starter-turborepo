import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkById, createLink } from "@cms/database";

/**
 * POST /api/links/[id]/duplicate - Duplicate a link
 */
async function handlePOST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }
    if (!authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "User ID not found" }, { status: 400 });
    }

    const { workspaceId, userId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }
    if (!userId) {
      return NextResponse.json({ success: false, message: "User ID not found" }, { status: 400 });
    }

    const { id } = await params;

    // Verify link belongs to workspace
    const existingLink = await getLinkById(id, workspaceId);
    if (!existingLink) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    // Create a duplicate with a new key (let the service auto-generate one)
    const tagIds = (existingLink.tags || []).map((tag: { id: string }) => tag.id);

    const duplicatedLink = await createLink({
      url: existingLink.url,
      domain: existingLink.domain,
      title: existingLink.title ? `${existingLink.title} (copy)` : undefined,
      description: existingLink.description || undefined,
      image: existingLink.image || undefined,
      utmSource: existingLink.utmSource || undefined,
      utmMedium: existingLink.utmMedium || undefined,
      utmCampaign: existingLink.utmCampaign || undefined,
      utmTerm: existingLink.utmTerm || undefined,
      utmContent: existingLink.utmContent || undefined,
      expiresAt: existingLink.expiresAt ? existingLink.expiresAt.toISOString() : undefined,
      expiredUrl: existingLink.expiredUrl || undefined,
      password: existingLink.password || undefined,
      folderId: existingLink.folderId || undefined,
      tagIds: tagIds.length > 0 ? tagIds : undefined,
      workspaceId,
      userId,
    });

    return NextResponse.json({
      success: true,
      message: "Link duplicated successfully",
      data: duplicatedLink,
    });
  } catch (error) {
    console.error("Error duplicating link:", error);
    const message = error instanceof Error ? error.message : "Failed to duplicate link";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// POST: Allow admins and editors to duplicate links
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
