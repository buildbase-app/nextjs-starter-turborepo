/**
 * DELETE /api/campaigns/[id]/recipients/[recipientId]
 * Remove a single recipient from a DRAFT or SCHEDULED campaign.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getCampaignById, deleteCampaignRecipient } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string; recipientId: string }> };

async function handleDELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id, recipientId } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, id, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  if (!["DRAFT", "SCHEDULED"].includes(campaign.status)) {
    return NextResponse.json({ error: "Cannot remove recipients from an active campaign" }, { status: 422 });
  }

  const deleted = await deleteCampaignRecipient(prisma, recipientId, id, user.workspaceId);
  if (!deleted) return NextResponse.json({ error: "Recipient not found" }, { status: 404 });

  return NextResponse.json({ success: true });
}

export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
