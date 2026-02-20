import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listLinks, createLink } from "@cms/database";
import { createLinkSchema } from "@/lib/validations/link";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";
import { RATE_LIMIT_CONFIGS } from "@cms/cache/factory";

/**
 * GET /api/links - List links
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);

    // Pagination and filters
    const page = parseInt(searchParams.get("$page") || "1", 10);
    const limit = parseInt(searchParams.get("$limit") || "50", 10);
    const folderId = searchParams.get("folderId") || undefined;
    const tagIdsParam = searchParams.get("tagIds");
    const tagIds = tagIdsParam ? tagIdsParam.split(",").filter(Boolean) : undefined;
    const search = searchParams.get("search") || undefined;
    const archivedParam = searchParams.get("archived");
    const archived = archivedParam !== null ? archivedParam === "true" : undefined;
    const domain = searchParams.get("domain") || undefined;
    const sortBy = (searchParams.get("sortBy") || undefined) as
      | "createdAt"
      | "clicks"
      | "lastClicked"
      | "updatedAt"
      | undefined;
    const sortOrder = (searchParams.get("sortOrder") || undefined) as "asc" | "desc" | undefined;
    const userId = searchParams.get("userId") || undefined;
    const tenantId = searchParams.get("tenantId") || undefined;

    // List links using service
    const result = await listLinks({
      workspaceId,
      page,
      limit,
      folderId,
      tagIds,
      search,
      archived,
      domain,
      userId,
      tenantId,
      sortBy,
      sortOrder,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list links";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/links - Create a link
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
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

    const body = await request.json();
    const parsed = createLinkSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    // Create link using service
    const { expiresAt: expiresAtStr, folderId, ...rest } = parsed.data;
    const link = await createLink({
      ...rest,
      expiresAt: expiresAtStr ? new Date(expiresAtStr) : undefined,
      folderId: folderId ?? undefined,
      workspaceId,
      userId,
    });

    // Dispatch webhook
    import("@/lib/webhooks/dispatch").then(({ dispatchWebhook }) => {
      dispatchWebhook("link.created", workspaceId, { link }).catch(() => {});
    });

    // Schedule A/B test completion if test variants are set (default: 14 days)
    if (parsed.data.testVariants && parsed.data.testVariants.length > 0) {
      import("@cms/qstash/factory").then(({ defaultQStashClient }) => {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
        const internalSecret = process.env.INTERNAL_API_SECRET || "";
        defaultQStashClient
          .publishJSON({
            url: `${appUrl}/api/cron/ab-test-completion`,
            body: { linkId: link.id },
            headers: { "x-internal-secret": internalSecret },
            retries: 3,
            delay: 14 * 24 * 60 * 60, // 14 days in seconds
          })
          .catch(() => {});
      });
    }

    return NextResponse.json({
      success: true,
      data: link,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create link";
    const status =
      error instanceof Error && (error.message.includes("already exists") || error.message.includes("duplicate"))
        ? 409
        : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

// GET: Allow all workspace members to list links
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// POST: Allow admins and editors to create links (rate-limited)
const rateLimitedPOST = async (request: NextRequest, ...args: any[]): Promise<NextResponse> => {
  const response = await applyRateLimit(request, handlePOST, { config: RATE_LIMIT_CONFIGS.API }, ...args);
  return response as NextResponse;
};
export const POST = withPermissionCheck(rateLimitedPOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
