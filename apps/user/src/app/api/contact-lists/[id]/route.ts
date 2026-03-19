/**
 * GET    /api/contact-lists/[id]
 * PATCH  /api/contact-lists/[id]
 * DELETE /api/contact-lists/[id]
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getContactListById, updateContactList, deleteContactList } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const list = await getContactListById(prisma, id, user.workspaceId);
  if (!list) return NextResponse.json({ error: "List not found" }, { status: 404 });
  return NextResponse.json(list);
}

async function handlePATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const body = (await request.json()) as { name?: string; description?: string | null };
  const list = await updateContactList(prisma, id, user.workspaceId, body);
  if (!list) return NextResponse.json({ error: "List not found" }, { status: 404 });
  return NextResponse.json(list);
}

async function handleDELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const deleted = await deleteContactList(prisma, id, user.workspaceId);
  if (!deleted) return NextResponse.json({ error: "List not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
