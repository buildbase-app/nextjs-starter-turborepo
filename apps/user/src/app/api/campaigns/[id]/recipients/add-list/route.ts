/**
 * POST /api/campaigns/[id]/recipients/add-list
 * Add all contacts from a contact list as campaign recipients.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getCampaignById, addCampaignRecipients, getContactsByListId } from "@cms/database";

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

  const body = (await request.json()) as { listId?: string };
  if (!body.listId) return NextResponse.json({ error: "listId is required" }, { status: 400 });

  const contacts = await getContactsByListId(prisma, body.listId, user.workspaceId);
  if (contacts.length === 0) {
    return NextResponse.json({ added: 0, skipped: 0, message: "No contacts in list" });
  }

  const { added, skipped } = await addCampaignRecipients(
    prisma,
    id,
    user.workspaceId,
    contacts.map(c => ({
      email: c.email,
      name: c.name ?? undefined,
      metadata: c.metadata ?? undefined,
    }))
  );

  return NextResponse.json({ added, skipped });
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
