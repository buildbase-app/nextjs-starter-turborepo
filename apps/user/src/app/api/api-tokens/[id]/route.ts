/**
 * API Token Management — Single token
 * DELETE /api/api-tokens/:id  — revoke a token
 */

import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { deleteApiToken } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const user = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
  if (!user?.workspaceId) {
    return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
  }

  const { id } = await params;

  const deleted = await deleteApiToken(id, user.workspaceId);
  if (!deleted) {
    return NextResponse.json({ success: false, message: "API token not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, message: "API token revoked successfully" });
}

// Only workspace admins can revoke API tokens
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
