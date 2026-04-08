/**
 * GET /api/dashboard/stats — aggregate stats for the dashboard
 * Returns total contacts, templates, active campaigns, and emails sent.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import {
  prisma,
  listContacts,
  listEmailTemplates,
  listCampaigns,
  getSentEmailStats,
  listEmailProviders,
} from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

async function handleGET(request: NextRequest): Promise<NextResponse> {
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) {
    return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
  }

  const workspaceId = user.workspaceId;

  const [contactsResult, templatesResult, campaignsResult, emailStats, providers] = await Promise.all([
    listContacts(prisma, workspaceId, { skip: 0, take: 1 }),
    listEmailTemplates(prisma, { workspaceId, page: 1, limit: 1 }),
    listCampaigns(prisma, workspaceId, { skip: 0, take: 1000 }),
    getSentEmailStats(prisma, { workspaceId }),
    listEmailProviders(prisma, workspaceId),
  ]);

  const activeCampaigns = campaignsResult.campaigns.filter(
    c => c.status === "SCHEDULED" || c.status === "SENDING"
  ).length;

  const recentCampaigns = [...campaignsResult.campaigns]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map(c => ({
      id: c.id,
      name: c.name,
      status: c.status,
      sentCount: c.sentCount,
      createdAt: c.createdAt,
      sentAt: c.sentAt ?? null,
    }));

  return NextResponse.json({
    totalContacts: contactsResult.total,
    totalTemplates: templatesResult.total,
    totalCampaigns: campaignsResult.total,
    activeCampaigns,
    emailsSent: emailStats.sent + emailStats.delivered,
    hasEmailProvider: providers.length > 0,
    recentCampaigns,
  });
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
