/**
 * GET    /api/email-templates/[id]  — get single template
 * PATCH  /api/email-templates/[id]  — update (save from editor)
 * DELETE /api/email-templates/[id]  — delete
 *
 * All handlers verify the template belongs to the requesting workspace.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getEmailTemplateById, updateEmailTemplate, deleteEmailTemplate } from "@cms/database";
import { prisma } from "@cms/database";
import type { UpdateEmailTemplateInput } from "@cms/database";
import { isValidObjectId } from "@cms/api-helpers/validate-request";

type AuthedRequest = NextRequest & {
  authenticatedUser?: { workspaceId?: string; userId?: string };
};
type RouteContext = { params: Promise<{ id: string }> };

/** Returns the template only if it belongs to the requesting workspace. */
async function getOwnedTemplate(id: string, workspaceId: string) {
  if (!isValidObjectId(id)) return null;
  const template = await getEmailTemplateById(prisma, id);
  if (!template || template.workspaceId !== workspaceId) return null;
  return template;
}

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await context.params;
    const template = await getOwnedTemplate(id, user.workspaceId);
    if (!template) return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: template });
  } catch (err) {
    console.error("[email-templates/:id GET]", err);
    return NextResponse.json({ success: false, message: "Failed to get template" }, { status: 500 });
  }
}

async function handlePATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await context.params;
    if (!(await getOwnedTemplate(id, user.workspaceId))) {
      return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
    }

    const body = (await request.json()) as Partial<UpdateEmailTemplateInput & { design?: string }>;

    const updates: UpdateEmailTemplateInput = {};
    if (body.name) updates.name = body.name;
    if (body.subject !== undefined) updates.subject = body.subject;
    if (body.design) updates.design = body.design;
    if (body.html) updates.html = body.html;

    const template = await updateEmailTemplate(prisma, id, updates);
    return NextResponse.json({ success: true, data: template });
  } catch (err) {
    console.error("[email-templates/:id PATCH]", err);
    return NextResponse.json({ success: false, message: "Failed to update template" }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await context.params;
    if (!(await getOwnedTemplate(id, user.workspaceId))) {
      return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
    }

    await deleteEmailTemplate(prisma, id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[email-templates/:id DELETE]", err);
    return NextResponse.json({ success: false, message: "Failed to delete template" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const PATCH = withPermissionCheck(handlePATCH, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
