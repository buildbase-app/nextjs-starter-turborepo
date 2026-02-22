import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getDomainById, updateDomain, deleteDomain } from "@cms/database";
import { updateDomainSchema } from "@/lib/validations/domain";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/domains/[id] - Get domain details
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

    // Get domain using service
    const domain = await getDomainById(id, workspaceId);

    if (!domain) {
      return NextResponse.json({ success: false, message: "Domain not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: domain,
    });
  } catch (error) {
    console.error("Error getting domain:", error);
    return NextResponse.json({ success: false, message: "Failed to get domain" }, { status: 500 });
  }
}

/**
 * PATCH /api/domains/[id] - Update domain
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

    // Verify domain exists and belongs to workspace
    const existingDomain = await getDomainById(id, workspaceId);
    if (!existingDomain) {
      return NextResponse.json({ success: false, message: "Domain not found" }, { status: 404 });
    }

    const body = await request.json();

    // Validate input with Zod
    const parseResult = updateDomainSchema.safeParse(body);
    if (!parseResult.success) {
      const errorMessage = parseResult.error.errors.map(e => e.message).join(", ");
      return NextResponse.json({ success: false, message: errorMessage }, { status: 400 });
    }

    // Update domain using service
    const domain = await updateDomain(id, workspaceId, parseResult.data);

    return NextResponse.json({
      success: true,
      data: domain,
    });
  } catch (error) {
    console.error("Error updating domain:", error);
    const message = error instanceof Error ? error.message : "Failed to update domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * DELETE /api/domains/[id] - Delete domain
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

    // Verify domain exists and belongs to workspace
    const existingDomain = await getDomainById(id, workspaceId);
    if (!existingDomain) {
      return NextResponse.json({ success: false, message: "Domain not found" }, { status: 404 });
    }

    // Delete domain using service
    await deleteDomain(id, workspaceId);

    return NextResponse.json({
      success: true,
      message: "Domain deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting domain:", error);
    const message = error instanceof Error ? error.message : "Failed to delete domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// GET: Allow all workspace members to view domains
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// PATCH: Allow admins only to update domains
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN]);

// DELETE: Allow admins only to delete domains
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
