import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";

const VALID_FLAGS = [
  "abTesting",
  "conversions",
  "webhooks",
  "analytics",
  "customDomains",
  "linkCloaking",
  "passwordProtection",
  "apiAccess",
] as const;

/**
 * GET /api/workspaces/feature-flags - Get workspace feature flags
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: authenticatedUser.workspaceId },
      select: { featureFlags: true },
    });

    if (!workspace) {
      return NextResponse.json({ success: false, message: "Workspace not found" }, { status: 404 });
    }

    const flags = (workspace.featureFlags as Record<string, boolean>) || {};
    return NextResponse.json({ success: true, data: flags });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get feature flags";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * PATCH /api/workspaces/feature-flags - Update workspace feature flags
 */
async function handlePATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const body = await request.json();

    // Validate only known flags are being set
    const invalidFlags = Object.keys(body).filter(key => !(VALID_FLAGS as readonly string[]).includes(key));
    if (invalidFlags.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Invalid flags: ${invalidFlags.join(", ")}. Valid flags: ${VALID_FLAGS.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Validate all values are booleans
    const nonBooleans = Object.entries(body).filter(([, v]) => typeof v !== "boolean");
    if (nonBooleans.length > 0) {
      return NextResponse.json(
        { success: false, message: "All feature flag values must be booleans" },
        { status: 400 }
      );
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: authenticatedUser.workspaceId },
      select: { featureFlags: true },
    });

    if (!workspace) {
      return NextResponse.json({ success: false, message: "Workspace not found" }, { status: 404 });
    }

    const existingFlags = (workspace.featureFlags as Record<string, boolean>) || {};
    const updatedFlags = { ...existingFlags, ...body };

    await prisma.workspace.update({
      where: { id: authenticatedUser.workspaceId },
      data: { featureFlags: updatedFlags },
    });

    return NextResponse.json({ success: true, data: updatedFlags });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update feature flags";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN]);
