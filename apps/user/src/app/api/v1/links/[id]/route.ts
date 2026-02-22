/**
 * Public REST API — Single link
 * GET    /api/v1/links/:id  — get a link     (requires links:read)
 * PATCH  /api/v1/links/:id  — update a link  (requires links:write)
 * DELETE /api/v1/links/:id  — delete a link  (requires links:write)
 *
 * Auth: Bearer <api-token>
 */

import { NextRequest, NextResponse } from "next/server";
import { withApiTokenAuth } from "@cms/helpers/auth";
import { getLinkById, updateLink, deleteLink } from "@cms/database";
import { updateLinkSchema } from "@/lib/validations/link";
import { invalidateLinkCache } from "@/lib/cache/link-cache";
import type { ApiTokenAuthContext } from "@cms/helpers/auth";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ─── GET ─────────────────────────────────────────────────────────────────────

async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const ctx = (request as any).apiTokenContext as ApiTokenAuthContext;
  const { id } = await params;

  const link = await getLinkById(id, ctx.workspaceId);
  if (!link) {
    return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: link });
}

// ─── PATCH ───────────────────────────────────────────────────────────────────

async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const ctx = (request as any).apiTokenContext as ApiTokenAuthContext;
  const { id } = await params;

  const existing = await getLinkById(id, ctx.workspaceId);
  if (!existing) {
    return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const { expiresAt: expiresAtStr, domain: _domain, ...updateData } = parsed.data;
  const link = await updateLink(id, ctx.workspaceId, {
    ...updateData,
    expiresAt: expiresAtStr ? new Date(expiresAtStr) : expiresAtStr === null ? null : undefined,
  });

  invalidateLinkCache(existing.domain, existing.key).catch(() => {});

  return NextResponse.json({ success: true, data: link });
}

// ─── DELETE ──────────────────────────────────────────────────────────────────

async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const ctx = (request as any).apiTokenContext as ApiTokenAuthContext;
  const { id } = await params;

  const existing = await getLinkById(id, ctx.workspaceId);
  if (!existing) {
    return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
  }

  await deleteLink(id, ctx.workspaceId);
  invalidateLinkCache(existing.domain, existing.key).catch(() => {});

  return NextResponse.json({ success: true, message: "Link deleted successfully" });
}

// ─── Exports ─────────────────────────────────────────────────────────────────

export const GET = withApiTokenAuth(handleGET, "links:read");
export const PATCH = withApiTokenAuth(handlePATCH, "links:write");
export const DELETE = withApiTokenAuth(handleDELETE, "links:write");
