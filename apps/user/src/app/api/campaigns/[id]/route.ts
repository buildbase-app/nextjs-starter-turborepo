/**
 * GET    /api/campaigns/[id]  — get a campaign
 * PATCH  /api/campaigns/[id]  — update a campaign
 * DELETE /api/campaigns/[id]  — delete a campaign and its recipients
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getCampaignById, updateCampaign, deleteCampaign } from "@cms/database";
import { isValidObjectId } from "@cms/api-helpers/validate-request";

type AuthedRequest = NextRequest & {
  authenticatedUser?: { workspaceId?: string };
};

type RouteContext = { params: Promise<{ id: string }> };

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, id, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  return NextResponse.json(campaign);
}

async function handlePATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  try {
    const body = (await request.json()) as Record<string, unknown>;

    const updated = await updateCampaign(prisma, id, user.workspaceId, {
      name: typeof body.name === "string" ? body.name : undefined,
      subject: typeof body.subject === "string" ? body.subject : undefined,
      fromName: body.fromName === null ? null : typeof body.fromName === "string" ? body.fromName : undefined,
      replyTo: body.replyTo === null ? null : typeof body.replyTo === "string" ? body.replyTo : undefined,
      templateId:
        body.templateId === null
          ? null
          : typeof body.templateId === "string" && isValidObjectId(body.templateId)
            ? body.templateId
            : undefined,
      trackingType: typeof body.trackingType === "string" ? body.trackingType : undefined,
      scheduledAt:
        body.scheduledAt === null ? null : body.scheduledAt ? new Date(body.scheduledAt as string) : undefined,
    });

    if (!updated) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("[campaigns PATCH]", error);
    return NextResponse.json({ error: "Failed to update campaign" }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  try {
    const deleted = await deleteCampaign(prisma, id, user.workspaceId);
    if (!deleted) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[campaigns DELETE]", error);
    return NextResponse.json({ error: "Failed to delete campaign" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
