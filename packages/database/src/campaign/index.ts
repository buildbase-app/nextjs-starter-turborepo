import type { PrismaClient, CampaignStatus, CampaignRecipientStatus } from "@prisma/client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CreateCampaignInput {
  workspaceId: string;
  name: string;
  subject: string;
  fromName?: string;
  replyTo?: string;
  templateId?: string;
  trackingType?: string;
  scheduledAt?: Date;
  createdById?: string;
}

export interface UpdateCampaignInput {
  name?: string;
  subject?: string;
  fromName?: string | null;
  replyTo?: string | null;
  templateId?: string | null;
  trackingType?: string;
  scheduledAt?: Date | null;
  status?: CampaignStatus;
  sentAt?: Date;
  totalRecipients?: number;
  sentCount?: number;
  failedCount?: number;
  openCount?: number;
  clickCount?: number;
}

export interface CampaignRecipientRow {
  email: string;
  name?: string;
  metadata?: Record<string, unknown>;
}

export interface ListCampaignsOptions {
  skip?: number;
  take?: number;
}

export interface ListRecipientsOptions {
  skip?: number;
  take?: number;
  status?: CampaignRecipientStatus;
}

// ─── Campaign CRUD ────────────────────────────────────────────────────────────

export async function createCampaign(prisma: PrismaClient, input: CreateCampaignInput) {
  const { scheduledAt, ...rest } = input;
  return prisma.campaign.create({
    data: {
      ...rest,
      status: scheduledAt ? ("SCHEDULED" as CampaignStatus) : ("DRAFT" as CampaignStatus),
      scheduledAt,
    },
  });
}

export async function getCampaignById(prisma: PrismaClient, id: string, workspaceId: string) {
  return prisma.campaign.findFirst({
    where: { id, workspaceId },
  });
}

export async function listCampaigns(prisma: PrismaClient, workspaceId: string, options: ListCampaignsOptions = {}) {
  const { skip = 0, take = 20 } = options;
  const [campaigns, total] = await Promise.all([
    prisma.campaign.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.campaign.count({ where: { workspaceId } }),
  ]);
  return { campaigns, total };
}

export async function updateCampaign(prisma: PrismaClient, id: string, workspaceId: string, data: UpdateCampaignInput) {
  const campaign = await prisma.campaign.findFirst({ where: { id, workspaceId } });
  if (!campaign) return null;
  return prisma.campaign.update({ where: { id }, data });
}

export async function deleteCampaign(prisma: PrismaClient, id: string, workspaceId: string) {
  const campaign = await prisma.campaign.findFirst({ where: { id, workspaceId } });
  if (!campaign) return false;
  // Delete recipients first then campaign
  await prisma.campaignRecipient.deleteMany({ where: { campaignId: id } });
  await prisma.campaign.delete({ where: { id } });
  return true;
}

// ─── Campaign Status ──────────────────────────────────────────────────────────

export async function getCampaignStatusData(prisma: PrismaClient, id: string, workspaceId: string) {
  const campaign = await prisma.campaign.findFirst({ where: { id, workspaceId } });
  if (!campaign) return null;

  const recipientCounts = await prisma.campaignRecipient.groupBy({
    by: ["status"],
    where: { campaignId: id },
    _count: true,
  });

  const counts = recipientCounts.reduce(
    (acc, curr) => {
      acc[curr.status] = curr._count;
      return acc;
    },
    {} as Record<string, number>
  );

  return { campaign, recipientCounts: counts };
}

// ─── Recipient Management ─────────────────────────────────────────────────────

export async function addCampaignRecipients(
  prisma: PrismaClient,
  campaignId: string,
  workspaceId: string,
  rows: CampaignRecipientRow[]
) {
  if (rows.length === 0) return { added: 0, skipped: 0 };

  const emails = rows.map(r => r.email.toLowerCase().trim());
  const existing = await prisma.campaignRecipient.findMany({
    where: { campaignId, email: { in: emails } },
    select: { email: true },
  });
  const existingEmails = new Set(existing.map(r => r.email.toLowerCase().trim()));

  const toAdd = rows.filter(r => !existingEmails.has(r.email.toLowerCase().trim()));
  if (toAdd.length === 0) return { added: 0, skipped: rows.length };

  await prisma.campaignRecipient.createMany({
    data: toAdd.map(r => ({
      campaignId,
      workspaceId,
      email: r.email.toLowerCase().trim(),
      name: r.name ?? "",
      status: "PENDING" as CampaignRecipientStatus,
      metadata: r.metadata ?? null,
    })),
  });

  await prisma.campaign.update({
    where: { id: campaignId },
    data: { totalRecipients: { increment: toAdd.length } },
  });

  return { added: toAdd.length, skipped: rows.length - toAdd.length };
}

export async function listCampaignRecipients(
  prisma: PrismaClient,
  campaignId: string,
  workspaceId: string,
  options: ListRecipientsOptions = {}
) {
  const { skip = 0, take = 20, status } = options;
  const where = { campaignId, workspaceId, ...(status ? { status } : {}) };

  const [recipients, total] = await Promise.all([
    prisma.campaignRecipient.findMany({
      where,
      orderBy: { createdAt: "asc" },
      skip,
      take,
    }),
    prisma.campaignRecipient.count({ where }),
  ]);
  return { recipients, total };
}

export async function getRecipientCountsByCampaign(prisma: PrismaClient, campaignId: string) {
  const counts = await prisma.campaignRecipient.groupBy({
    by: ["status"],
    where: { campaignId },
    _count: true,
  });
  return counts.reduce((acc, curr) => ({ ...acc, [curr.status]: curr._count }), {} as Record<string, number>);
}

export async function getPendingRecipients(prisma: PrismaClient, campaignId: string, take: number) {
  return prisma.campaignRecipient.findMany({
    where: { campaignId, status: "PENDING" },
    take,
    orderBy: { createdAt: "asc" },
  });
}

export async function updateCampaignRecipient(
  prisma: PrismaClient,
  id: string,
  data: {
    status?: CampaignRecipientStatus;
    sentAt?: Date;
    openedAt?: Date;
    clickedAt?: Date;
    trackingId?: string;
  }
) {
  return prisma.campaignRecipient.update({ where: { id }, data });
}

export async function findRecipientByTrackingId(prisma: PrismaClient, trackingId: string) {
  return prisma.campaignRecipient.findUnique({ where: { trackingId } });
}

export async function incrementCampaignCount(
  prisma: PrismaClient,
  campaignId: string,
  field: "sentCount" | "failedCount" | "openCount" | "clickCount"
) {
  return prisma.campaign.update({
    where: { id: campaignId },
    data: { [field]: { increment: 1 } },
  });
}
