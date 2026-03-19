import { randomUUID } from "crypto";
import type {
  PrismaClient,
  CampaignStatus,
  CampaignRecipientStatus,
  CampaignTrackingType,
  Prisma,
} from "@prisma/client";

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
  unsubscribeCount?: number;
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
  /** Prisma enum status OR virtual filter "OPENED" | "CLICKED" */
  status?: CampaignRecipientStatus | "OPENED" | "CLICKED";
}

// ─── Campaign CRUD ────────────────────────────────────────────────────────────

export async function createCampaign(prisma: PrismaClient, input: CreateCampaignInput) {
  const { scheduledAt, trackingType, ...rest } = input;
  return prisma.campaign.create({
    data: {
      ...rest,
      status: scheduledAt ? ("SCHEDULED" as CampaignStatus) : ("DRAFT" as CampaignStatus),
      scheduledAt,
      ...(trackingType ? { trackingType: trackingType as CampaignTrackingType } : {}),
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
  const { trackingType, ...rest } = data;
  return prisma.campaign.update({
    where: { id },
    data: {
      ...rest,
      ...(trackingType ? { trackingType: trackingType as CampaignTrackingType } : {}),
    },
  });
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
      metadata: (r.metadata ?? null) as Prisma.InputJsonValue | null,
      trackingId: randomUUID(),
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

  // "OPENED" and "CLICKED" are virtual filters based on timestamp presence
  if (status === "OPENED") {
    const where = { campaignId, workspaceId, openedAt: { not: null } };
    const [recipients, total] = await Promise.all([
      prisma.campaignRecipient.findMany({ where, orderBy: { openedAt: "desc" }, skip, take }),
      prisma.campaignRecipient.count({ where }),
    ]);
    return { recipients, total };
  }

  if (status === "CLICKED") {
    const where = { campaignId, workspaceId, clickedAt: { not: null } };
    const [recipients, total] = await Promise.all([
      prisma.campaignRecipient.findMany({ where, orderBy: { clickedAt: "desc" }, skip, take }),
      prisma.campaignRecipient.count({ where }),
    ]);
    return { recipients, total };
  }

  const where = {
    campaignId,
    workspaceId,
    ...(status ? { status: status as CampaignRecipientStatus } : {}),
  };
  const [recipients, total] = await Promise.all([
    prisma.campaignRecipient.findMany({ where, orderBy: { createdAt: "asc" }, skip, take }),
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
  field: "sentCount" | "failedCount" | "openCount" | "clickCount" | "unsubscribeCount"
) {
  return prisma.campaign.update({
    where: { id: campaignId },
    data: { [field]: { increment: 1 } },
  });
}

// ─── Campaign status transitions ──────────────────────────────────────────────

/** Set campaign status (ownership must be verified by the caller first). */
export async function setCampaignStatus(prisma: PrismaClient, id: string, status: CampaignStatus) {
  return prisma.campaign.update({ where: { id }, data: { status } });
}

/** Mark campaign as fully sent: status=SENT + sentAt=now. */
export async function markCampaignSent(prisma: PrismaClient, id: string) {
  return prisma.campaign.update({
    where: { id },
    data: { status: "SENT" as CampaignStatus, sentAt: new Date() },
  });
}

// ─── Recipient tracking helpers ───────────────────────────────────────────────

/** Count recipients still waiting to be sent. */
export async function countPendingRecipients(prisma: PrismaClient, campaignId: string): Promise<number> {
  return prisma.campaignRecipient.count({ where: { campaignId, status: "PENDING" } });
}

/**
 * Record the first open for a recipient (atomic: only updates when openedAt is null).
 * Returns true if this was the first open (i.e. the row was actually updated).
 */
export async function recordFirstOpen(prisma: PrismaClient, recipientId: string, campaignId: string): Promise<boolean> {
  const result = await prisma.campaignRecipient.updateMany({
    where: { id: recipientId, campaignId, openedAt: null },
    data: { openedAt: new Date() },
  });
  return result.count > 0;
}

/**
 * Record the first click for a recipient (atomic: only updates when clickedAt is null).
 * Returns true if this was the first click.
 */
export async function recordFirstClick(
  prisma: PrismaClient,
  recipientId: string,
  campaignId: string
): Promise<boolean> {
  const result = await prisma.campaignRecipient.updateMany({
    where: { id: recipientId, campaignId, clickedAt: null },
    data: { clickedAt: new Date() },
  });
  return result.count > 0;
}

/**
 * Record first unsubscribe for a recipient (atomic: only updates when unsubscribedAt is null).
 * Returns true if this was the first unsubscribe.
 */
export async function recordUnsubscribe(
  prisma: PrismaClient,
  recipientId: string,
  campaignId: string
): Promise<boolean> {
  const result = await prisma.campaignRecipient.updateMany({
    where: { id: recipientId, campaignId, unsubscribedAt: null },
    data: { unsubscribedAt: new Date() },
  });
  return result.count > 0;
}

/**
 * Delete a single recipient from a campaign (ownership verified).
 * Decrements campaign.totalRecipients by 1.
 * Returns false if the recipient doesn't exist or doesn't belong to the campaign.
 */
export async function deleteCampaignRecipient(
  prisma: PrismaClient,
  recipientId: string,
  campaignId: string,
  workspaceId: string
): Promise<boolean> {
  const recipient = await prisma.campaignRecipient.findFirst({
    where: { id: recipientId, campaignId, workspaceId },
  });
  if (!recipient) return false;

  await prisma.campaignRecipient.delete({ where: { id: recipientId } });
  await prisma.campaign.update({
    where: { id: campaignId },
    data: { totalRecipients: { decrement: 1 } },
  });
  return true;
}

/**
 * Find all SCHEDULED campaigns whose scheduledAt is in the past.
 * Used by the cron job to auto-trigger sending.
 */
export async function getDueScheduledCampaigns(prisma: PrismaClient) {
  return prisma.campaign.findMany({
    where: {
      status: "SCHEDULED" as CampaignStatus,
      scheduledAt: { lte: new Date() },
    },
  });
}

/**
 * Find all campaigns currently in SENDING state (across all workspaces).
 * Used by the server-side batch-processing cron.
 */
export async function getSendingCampaigns(prisma: PrismaClient) {
  return prisma.campaign.findMany({
    where: { status: "SENDING" as CampaignStatus },
  });
}
