/** POST /api/campaigns/[id]/cancel — cancel a campaign */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getCampaignById } from "@cms/database";
import type { CampaignStatus } from "@prisma/client";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, id, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  if (["SENT", "CANCELED"].includes(campaign.status)) {
    return NextResponse.json({ error: `Cannot cancel a ${campaign.status} campaign` }, { status: 422 });
  }

  await prisma.campaign.update({ where: { id }, data: { status: "CANCELED" as CampaignStatus } });
  return NextResponse.json({ success: true });
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
