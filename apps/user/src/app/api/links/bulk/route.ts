import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkById, updateLink, deleteLink } from "@cms/database";
import { bulkOperationSchema } from "@/lib/validations/link";
import { invalidateLinkCache } from "@/lib/cache/link-cache";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";
import { RATE_LIMIT_CONFIGS } from "@cms/cache/factory";

/**
 * POST /api/links/bulk - Bulk operations on links
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = bulkOperationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { action, linkIds, folderId, tagIds } = parsed.data;
    let successCount = 0;
    let failureCount = 0;
    const errors: Array<{ linkId: string; error: string }> = [];

    switch (action) {
      case "delete": {
        for (const linkId of linkIds) {
          try {
            const link = await getLinkById(linkId, workspaceId);
            if (!link) {
              failureCount++;
              errors.push({ linkId, error: "Link not found" });
              continue;
            }
            await deleteLink(linkId, workspaceId);
            invalidateLinkCache(link.domain, link.key).catch(() => {});
            successCount++;
          } catch (err) {
            failureCount++;
            errors.push({ linkId, error: err instanceof Error ? err.message : "Failed to delete" });
          }
        }
        break;
      }

      case "archive": {
        for (const linkId of linkIds) {
          try {
            const link = await getLinkById(linkId, workspaceId);
            if (!link) {
              failureCount++;
              errors.push({ linkId, error: "Link not found" });
              continue;
            }
            await updateLink(linkId, workspaceId, { archived: true });
            invalidateLinkCache(link.domain, link.key).catch(() => {});
            successCount++;
          } catch (err) {
            failureCount++;
            errors.push({ linkId, error: err instanceof Error ? err.message : "Failed to archive" });
          }
        }
        break;
      }

      case "unarchive": {
        for (const linkId of linkIds) {
          try {
            const link = await getLinkById(linkId, workspaceId);
            if (!link) {
              failureCount++;
              errors.push({ linkId, error: "Link not found" });
              continue;
            }
            await updateLink(linkId, workspaceId, { archived: false });
            invalidateLinkCache(link.domain, link.key).catch(() => {});
            successCount++;
          } catch (err) {
            failureCount++;
            errors.push({ linkId, error: err instanceof Error ? err.message : "Failed to unarchive" });
          }
        }
        break;
      }

      case "move": {
        if (folderId === undefined) {
          return NextResponse.json(
            { success: false, message: "folderId is required for move action" },
            { status: 400 }
          );
        }

        for (const linkId of linkIds) {
          try {
            const link = await getLinkById(linkId, workspaceId);
            if (!link) {
              failureCount++;
              errors.push({ linkId, error: "Link not found" });
              continue;
            }
            await updateLink(linkId, workspaceId, { folderId });
            invalidateLinkCache(link.domain, link.key).catch(() => {});
            successCount++;
          } catch (err) {
            failureCount++;
            errors.push({ linkId, error: err instanceof Error ? err.message : "Failed to move" });
          }
        }
        break;
      }

      case "assignTags": {
        if (!Array.isArray(tagIds) || tagIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "tagIds array is required for assignTags action" },
            { status: 400 }
          );
        }

        for (const linkId of linkIds) {
          try {
            const link = await getLinkById(linkId, workspaceId);
            if (!link) {
              failureCount++;
              errors.push({ linkId, error: "Link not found" });
              continue;
            }
            const currentTagIds = (link.tags || []).map((tag: { id: string }) => tag.id);
            const mergedTagIds = [...new Set([...currentTagIds, ...tagIds])];
            await updateLink(linkId, workspaceId, { tagIds: mergedTagIds });
            successCount++;
          } catch (err) {
            failureCount++;
            errors.push({ linkId, error: err instanceof Error ? err.message : "Failed to assign tags" });
          }
        }
        break;
      }

      case "removeTags": {
        if (!Array.isArray(tagIds) || tagIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "tagIds array is required for removeTags action" },
            { status: 400 }
          );
        }

        for (const linkId of linkIds) {
          try {
            const link = await getLinkById(linkId, workspaceId);
            if (!link) {
              failureCount++;
              errors.push({ linkId, error: "Link not found" });
              continue;
            }
            const currentTagIds = (link.tags || []).map((tag: { id: string }) => tag.id);
            const remainingTagIds = currentTagIds.filter((tagId: string) => !tagIds.includes(tagId));
            await updateLink(linkId, workspaceId, { tagIds: remainingTagIds });
            successCount++;
          } catch (err) {
            failureCount++;
            errors.push({ linkId, error: err instanceof Error ? err.message : "Failed to remove tags" });
          }
        }
        break;
      }

      default:
        return NextResponse.json({ success: false, message: `Invalid action: ${action}` }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: {
        successCount,
        failureCount,
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to perform bulk operation";
    const status =
      error instanceof Error &&
      (error.message.includes("Maximum") || error.message.includes("required") || error.message.includes("Invalid"))
        ? 400
        : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

// POST: Allow admins and editors to perform bulk operations (rate-limited)
const rateLimitedPOST = async (request: NextRequest, ...args: any[]): Promise<NextResponse> => {
  const response = await applyRateLimit(request, handlePOST, { config: RATE_LIMIT_CONFIGS.STRICT }, ...args);
  // handlePOST always returns NextResponse, and rate limit errors also return NextResponse
  return response as NextResponse;
};
export const POST = withPermissionCheck(rateLimitedPOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
