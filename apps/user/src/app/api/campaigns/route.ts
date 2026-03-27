/**
 * GET  /api/campaigns  — list campaigns for the current workspace
 * POST /api/campaigns  — create a new campaign
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, createCampaign, listCampaigns } from "@cms/database";
import type { CreateCampaignInput } from "@cms/database";
import { isValidObjectId } from "@cms/api-helpers/validate-request";

type AuthedRequest = NextRequest & {
  authenticatedUser?: { workspaceId?: string; userId?: string };
};

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));

    const { campaigns, total } = await listCampaigns(prisma, user.workspaceId, {
      skip: (page - 1) * limit,
      take: limit,
    });

    return NextResponse.json({
      campaigns,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("[campaigns GET]", error);
    return NextResponse.json({ error: "Failed to fetch campaigns" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const body = (await request.json()) as Partial<CreateCampaignInput>;

    if (!body.name?.trim() || !body.subject?.trim()) {
      return NextResponse.json({ error: "Name and subject are required" }, { status: 400 });
    }

    const campaign = await createCampaign(prisma, {
      workspaceId: user.workspaceId,
      name: body.name.trim(),
      subject: body.subject.trim(),
      fromName: body.fromName ?? undefined,
      replyTo: body.replyTo ?? undefined,
      // Reject non-ObjectId templateId values (e.g. unresolved {{variables}})
      templateId: body.templateId && isValidObjectId(body.templateId) ? body.templateId : undefined,
      trackingType: body.trackingType ?? "ALL",
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
      createdById: user.userId ?? undefined,
    });

    return NextResponse.json(campaign, { status: 201 });
  } catch (error) {
    console.error("[campaigns POST]", error);
    return NextResponse.json({ error: "Failed to create campaign" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
