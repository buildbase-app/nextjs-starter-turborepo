/**
 * @cms/database - Get Email Template
 */

import type { PrismaClient, EmailTemplate } from "@prisma/client";

/** MongoDB ObjectId is exactly 24 hex characters (12 bytes). */
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

/**
 * Find email template by ID.
 * Returns null (instead of throwing a Prisma error) if the ID is not a valid ObjectId.
 */
export async function getEmailTemplateById(prisma: PrismaClient, id: string): Promise<EmailTemplate | null> {
  if (!OBJECT_ID_RE.test(id)) return null;
  return prisma.emailTemplate.findUnique({ where: { id } });
}

/**
 * Find email template by slug
 */
export async function getEmailTemplateBySlug(prisma: PrismaClient, slug: string): Promise<EmailTemplate | null> {
  return prisma.emailTemplate.findUnique({ where: { slug } });
}
