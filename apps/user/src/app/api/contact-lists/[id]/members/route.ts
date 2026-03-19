/**
 * GET  /api/contact-lists/[id]/members  — paginated members
 * POST /api/contact-lists/[id]/members  — add contacts by IDs
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, listContactListMembers, addContactsToList } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));

  const result = await listContactListMembers(prisma, id, user.workspaceId, {
    skip: (page - 1) * limit,
    take: limit,
  });
  if (!result) return NextResponse.json({ error: "List not found" }, { status: 404 });

  return NextResponse.json({
    list: result.list,
    members: result.members.map(m => m.contact),
    pagination: { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) },
  });
}

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const body = (await request.json()) as { contactIds?: string[] };
  if (!Array.isArray(body.contactIds) || body.contactIds.length === 0) {
    return NextResponse.json({ error: "contactIds array is required" }, { status: 400 });
  }

  const result = await addContactsToList(prisma, id, user.workspaceId, body.contactIds);
  return NextResponse.json(result);
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
