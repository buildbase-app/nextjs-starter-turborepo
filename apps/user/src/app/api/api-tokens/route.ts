/**
 * API Token Management (session-auth only)
 * GET  /api/api-tokens  — list tokens for workspace
 * POST /api/api-tokens  — create a new token (returns raw token ONCE)
 */

import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listApiTokens, createApiToken, ALL_SCOPES } from "@cms/database";
import { z } from "zod";

const createTokenSchema = z.object({
  name: z.string().min(1).max(100),
  scopes: z
    .array(z.enum(["links:read", "links:write"]))
    .min(1, "At least one scope is required")
    .default(["links:read"]),
  expiresAt: z.string().datetime().optional(),
});

// ─── GET ─────────────────────────────────────────────────────────────────────

async function handleGET(request: NextRequest): Promise<NextResponse> {
  const user = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
  if (!user?.workspaceId) {
    return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
  }

  const tokens = await listApiTokens(user.workspaceId);
  return NextResponse.json({ success: true, data: tokens });
}

// ─── POST ────────────────────────────────────────────────────────────────────

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const user = (request as any).authenticatedUser as { workspaceId?: string; userId?: string } | undefined;
  if (!user?.workspaceId) {
    return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
  }
  if (!user?.userId) {
    return NextResponse.json({ success: false, message: "User ID not found" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createTokenSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const { name, scopes, expiresAt } = parsed.data;

  const result = await createApiToken({
    workspaceId: user.workspaceId,
    name,
    scopes,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    createdBy: user.userId,
  });

  return NextResponse.json(
    {
      success: true,
      data: result,
      warning: "Store the token securely — it will not be shown again.",
    },
    { status: 201 }
  );
}

// ─── Exports ─────────────────────────────────────────────────────────────────

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

// Only workspace admins can create API tokens
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);
