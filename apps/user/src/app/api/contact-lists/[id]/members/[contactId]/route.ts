/**
 * DELETE /api/contact-lists/[id]/members/[contactId]
 * Remove a contact from a list (does not delete the contact itself).
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, removeContactFromList } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string; contactId: string }> };

async function handleDELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id, contactId } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const removed = await removeContactFromList(prisma, id, contactId, user.workspaceId);
  if (!removed) return NextResponse.json({ error: "Member not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
