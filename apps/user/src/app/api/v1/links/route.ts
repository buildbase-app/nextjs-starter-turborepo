/**
 * Public REST API — Links collection
 * GET  /api/v1/links   — list links (requires links:read scope)
 * POST /api/v1/links   — create a link (requires links:write scope)
 *
 * Auth: Bearer <api-token>
 */

import { NextRequest, NextResponse } from "next/server";
import { withApiTokenAuth } from "@cms/helpers/auth";
import { listLinks, createLink } from "@cms/database";
import { createLinkSchema } from "@/lib/validations/link";
import type { ApiTokenAuthContext } from "@cms/helpers/auth";

// ─── GET ─────────────────────────────────────────────────────────────────────

async function handleGET(request: NextRequest): Promise<NextResponse> {
  const ctx = (request as any).apiTokenContext as ApiTokenAuthContext;
  const { workspaceId } = ctx;
  const { searchParams } = new URL(request.url);

  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));
  const search = searchParams.get("search") || undefined;
  const domain = searchParams.get("domain") || undefined;
  const archived = searchParams.has("archived") ? searchParams.get("archived") === "true" : undefined;
  const sortBy = (searchParams.get("sortBy") || undefined) as
    | "createdAt"
    | "clicks"
    | "lastClicked"
    | "updatedAt"
    | undefined;
  const sortOrder = (searchParams.get("sortOrder") || undefined) as "asc" | "desc" | undefined;

  const result = await listLinks({
    workspaceId,
    page,
    limit,
    search,
    domain,
    archived,
    sortBy,
    sortOrder,
  });

  return NextResponse.json({ success: true, data: result });
}

// ─── POST ────────────────────────────────────────────────────────────────────

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const ctx = (request as any).apiTokenContext as ApiTokenAuthContext;
  const { workspaceId } = ctx;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const { expiresAt: expiresAtStr, folderId, ...rest } = parsed.data;

  // Use the userId of the token's creator as the link owner.
  // API tokens carry workspace-level identity; we attribute new links to whoever created the token.
  const link = await createLink({
    ...rest,
    expiresAt: expiresAtStr ? new Date(expiresAtStr) : undefined,
    folderId: folderId ?? undefined,
    workspaceId,
    userId: ctx.createdBy,
  });

  return NextResponse.json({ success: true, data: link }, { status: 201 });
}

// ─── Exports ─────────────────────────────────────────────────────────────────

export const GET = withApiTokenAuth(handleGET, "links:read");
export const POST = withApiTokenAuth(handlePOST, "links:write");
