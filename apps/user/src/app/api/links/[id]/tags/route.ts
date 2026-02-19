import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkById, updateLink } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/links/[id]/tags - Assign tags to link
 */
async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;

    const { id } = await params;
    const body = await request.json();
    const { tagIds } = body;

    if (!Array.isArray(tagIds)) {
      return NextResponse.json({ success: false, message: "tagIds must be an array" }, { status: 400 });
    }

    // Verify link belongs to workspace
    const existingLink = await getLinkById(id, workspaceId);
    if (!existingLink) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    // Get current tag IDs and merge with new ones (deduplicated)
    const currentTagIds = (existingLink.tags || []).map((tag: { id: string }) => tag.id);
    const mergedTagIds = [...new Set([...currentTagIds, ...tagIds])];

    // Update link with merged tags
    await updateLink(id, workspaceId, { tagIds: mergedTagIds });

    // Get updated link with tags
    const updatedLink = await getLinkById(id, workspaceId);

    return NextResponse.json({
      success: true,
      data: {
        tags: updatedLink?.tags || [],
      },
    });
  } catch (error) {
    console.error("Error assigning tags to link:", error);
    const message = error instanceof Error ? error.message : "Failed to assign tags";
    const status =
      error instanceof Error && error.message.includes("not found")
        ? 404
        : error instanceof Error && (error.message.includes("must be") || error.message.includes("Maximum"))
          ? 400
          : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

/**
 * DELETE /api/links/[id]/tags - Remove tags from link
 */
async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const tagIdsParam = searchParams.get("tagIds");

    // Parse tagIds from query or body
    let tagIds: string[] = [];
    if (tagIdsParam) {
      tagIds = tagIdsParam.split(",").filter(Boolean);
    } else {
      const body = await request.json().catch(() => ({}));
      if (Array.isArray(body.tagIds)) {
        tagIds = body.tagIds;
      }
    }

    if (tagIds.length === 0) {
      return NextResponse.json({ success: false, message: "tagIds is required" }, { status: 400 });
    }

    // Verify link belongs to workspace
    const existingLink = await getLinkById(id, workspaceId);
    if (!existingLink) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    // Get current tags and remove specified ones
    const currentTagIds = (existingLink.tags || []).map((tag: { id: string }) => tag.id);
    const remainingTagIds = currentTagIds.filter((tagId: string) => !tagIds.includes(tagId));

    // Update link with remaining tags
    await updateLink(id, workspaceId, { tagIds: remainingTagIds });

    return NextResponse.json({
      success: true,
      message: "Tags removed successfully",
    });
  } catch (error) {
    console.error("Error removing tags from link:", error);
    const message = error instanceof Error ? error.message : "Failed to remove tags";
    const status =
      error instanceof Error && error.message.includes("not found")
        ? 404
        : error instanceof Error && (error.message.includes("must be") || error.message.includes("Maximum"))
          ? 400
          : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

// POST/DELETE: Allow admins and editors to manage link tags
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
