/**
 * POST /api/campaigns/[id]/recipients/add-newsletter
 * Add all active newsletter subscribers from the workspace as campaign recipients.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getCampaignById, addCampaignRecipients } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, id, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  if (!["DRAFT", "SCHEDULED"].includes(campaign.status)) {
    return NextResponse.json({ error: "Cannot add recipients to an active campaign" }, { status: 422 });
  }

  try {
    const subscribers = await prisma.newsletterSubscriber.findMany({
      where: { workspaceId: user.workspaceId, status: "ACTIVE" },
      select: { email: true, metadata: true },
    });

    if (subscribers.length === 0) {
      return NextResponse.json({ added: 0, skipped: 0, message: "No active subscribers found" });
    }

    const { added, skipped } = await addCampaignRecipients(
      prisma,
      id,
      user.workspaceId,
      subscribers.map(s => ({
        email: s.email,
        metadata: (s.metadata as Record<string, unknown>) ?? undefined,
      }))
    );

    return NextResponse.json({ added, skipped });
  } catch (error) {
    console.error("[add-newsletter POST]", error);
    return NextResponse.json({ error: "Failed to add subscribers" }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
