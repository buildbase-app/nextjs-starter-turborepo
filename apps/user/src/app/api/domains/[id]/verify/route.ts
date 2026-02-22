import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getDomainById, verifyDomain } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/domains/[id]/verify - Trigger DNS verification for a domain
 */
async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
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
    const domain = await getDomainById(id, workspaceId);
    if (!domain) {
      return NextResponse.json({ success: false, message: "Domain not found" }, { status: 404 });
    }

    // Trigger DNS verification
    const verificationStatus = await verifyDomain(domain.slug);

    return NextResponse.json({
      success: true,
      data: verificationStatus,
    });
  } catch (error) {
    console.error("Error verifying domain:", error);
    const message = error instanceof Error ? error.message : "Failed to verify domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// POST: Allow admins only to trigger domain verification
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);
