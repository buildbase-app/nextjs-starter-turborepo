/**
 * @cms/database - Get Email Template
 */

import type { PrismaClient, EmailTemplate } from "@prisma/client";
import { isValidObjectId } from "@cms/api-helpers";

/**
 * Find email template by ID.
 * Returns null (instead of throwing a Prisma error) if the ID is not a valid ObjectId.
 */
export async function getEmailTemplateById(prisma: PrismaClient, id: string): Promise<EmailTemplate | null> {
  if (!isValidObjectId(id)) return null;
  return prisma.emailTemplate.findUnique({ where: { id } });
}

/**
 * Find email template by slug
 */
export async function getEmailTemplateBySlug(prisma: PrismaClient, slug: string): Promise<EmailTemplate | null> {
  return prisma.emailTemplate.findUnique({ where: { slug } });
}
