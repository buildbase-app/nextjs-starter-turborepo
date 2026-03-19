/**
 * GET  /api/email-templates  — list workspace templates
 * POST /api/email-templates  — create new template from editor
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { listEmailTemplates } from "@cms/database";
import { prisma } from "@cms/database";
import type { CreateEmailTemplateInput } from "@cms/database";
import slugify from "slugify";

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as NextRequest & { authenticatedUser?: { workspaceId?: string } }).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const templates = await listEmailTemplates(prisma, { workspaceId: user.workspaceId });
    return NextResponse.json({ success: true, data: templates });
  } catch (err) {
    console.error("[email-templates GET]", err);
    return NextResponse.json({ success: false, message: "Failed to list templates" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as NextRequest & { authenticatedUser?: { workspaceId?: string; userId?: string } })
      .authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const body = (await request.json()) as { name?: string; design?: string; subject?: string };
    const name = body.name ?? "Untitled email";

    const input: CreateEmailTemplateInput = {
      name,
      slug: `${slugify(name, { lower: true, strict: true })}-${Date.now()}`,
      subject: body.subject ?? "",
      html: "", // populated on export/send
      design: body.design ?? "[]",
      workspaceId: user.workspaceId,
      createdById: user.userId,
    };

    const template = await prisma.emailTemplate.create({ data: input });
    return NextResponse.json({ success: true, data: template }, { status: 201 });
  } catch (err) {
    console.error("[email-templates POST]", err);
    return NextResponse.json({ success: false, message: "Failed to create template" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const POST = withPermissionCheck(handlePOST, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
