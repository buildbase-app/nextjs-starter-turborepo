import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listDomains, createDomain } from "@cms/database";
import { createDomainSchema } from "@/lib/validations/domain";

/**
 * GET /api/domains - List workspace domains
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

    // Optional archived filter
    const archivedParam = searchParams.get("archived");
    const archived = archivedParam !== null ? archivedParam === "true" : undefined;

    // List domains using service
    const result = await listDomains({
      workspaceId,
      archived,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error listing domains:", error);
    const message = error instanceof Error ? error.message : "Failed to list domains";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/domains - Create a domain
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

    // Validate input with Zod
    const parseResult = createDomainSchema.safeParse(body);
    if (!parseResult.success) {
      const errorMessage = parseResult.error.errors.map(e => e.message).join(", ");
      return NextResponse.json({ success: false, message: errorMessage }, { status: 400 });
    }

    const { slug, placeholder, expiredUrl, notFoundUrl } = parseResult.data;

    // Create domain using service
    const domain = await createDomain({
      slug,
      workspaceId,
      placeholder,
      expiredUrl,
      notFoundUrl,
    });

    return NextResponse.json({
      success: true,
      data: domain,
    });
  } catch (error) {
    console.error("Error creating domain:", error);
    const message = error instanceof Error ? error.message : "Failed to create domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// GET: Allow all workspace members to list domains
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// POST: Allow admins only to create domains
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);
