/**
 * @cms/database - Create Link
 */

import { prisma } from "../index";
import type { Link } from "@prisma/client";
import type { CreateLinkInput } from "./types";
import { DEFAULT_KEY_LENGTH, KEY_PATTERN, MAX_KEY_LENGTH, MAX_TAGS_PER_LINK, RESERVED_KEYS } from "./constants";
import { isDomainValidForWorkspace } from "../domain/get-domain";
import { isKeyAllowed } from "../registered-domain/key-validation";
import { hashPassword } from "@cms/shortlink";

/**
 * Generate a random alphanumeric key of given length
 */
function generateRandomKey(length: number = DEFAULT_KEY_LENGTH): string {
  return Math.random()
    .toString(36)
    .substring(2, 2 + length);
}

/**
 * Create a new short link
 */
export async function createLink(data: CreateLinkInput): Promise<Link> {
  // Generate or validate key
  let key = data.key?.trim() || generateRandomKey();

  // Validate key format
  if (key.length > MAX_KEY_LENGTH) {
    throw new Error(`Key must be at most ${MAX_KEY_LENGTH} characters`);
  }

  if (!KEY_PATTERN.test(key)) {
    throw new Error("Key must contain only alphanumeric characters, hyphens, and underscores");
  }

  // Check reserved keys (global)
  if (RESERVED_KEYS.has(key.toLowerCase())) {
    throw new Error("This key is reserved and cannot be used");
  }

  // Check domain-specific key restrictions (blocked keys, extensions, prefixes, etc.)
  const keyCheck = await isKeyAllowed(data.domain, key);
  if (!keyCheck.allowed) {
    throw new Error(keyCheck.reason || "This key is not allowed");
  }

  // Enforce externalId uniqueness within workspace if provided
  if (data.externalId) {
    const existingByExternalId = await prisma.link.findFirst({
      where: { externalId: data.externalId, workspaceId: data.workspaceId },
      select: { id: true },
    });
    if (existingByExternalId) {
      throw new Error(`A link with externalId "${data.externalId}" already exists in this workspace`);
    }
  }

  // Ensure key uniqueness for domain+key
  if (data.key) {
    const existing = await prisma.link.findUnique({
      where: { domain_key: { domain: data.domain, key } },
    });
    if (existing) {
      throw new Error(`A link with key "${key}" already exists for domain "${data.domain}"`);
    }
  } else {
    // For auto-generated keys, keep generating until unique
    let attempts = 0;
    const maxAttempts = 10;
    while (attempts < maxAttempts) {
      const existing = await prisma.link.findUnique({
        where: { domain_key: { domain: data.domain, key } },
      });
      if (!existing) break;
      key = generateRandomKey();
      attempts++;
    }
    if (attempts >= maxAttempts) {
      throw new Error("Failed to generate a unique key. Please try again.");
    }
  }

  // Validate domain belongs to workspace (or is the default domain)
  const domainIsValid = await isDomainValidForWorkspace(data.domain, data.workspaceId);
  if (!domainIsValid) {
    throw new Error(`Domain "${data.domain}" is not configured for this workspace`);
  }

  // Construct short link
  const shortLink = `https://${data.domain}/${key}`;

  // Validate folder exists if provided
  if (data.folderId) {
    const folder = await prisma.linkFolder.findFirst({
      where: { id: data.folderId, workspaceId: data.workspaceId },
    });
    if (!folder) {
      throw new Error("Folder not found");
    }
  }

  // Validate tag IDs if provided
  if (data.tagIds && data.tagIds.length > 0) {
    if (data.tagIds.length > MAX_TAGS_PER_LINK) {
      throw new Error(`Maximum ${MAX_TAGS_PER_LINK} tags per link allowed`);
    }

    const uniqueTagIds = [...new Set(data.tagIds)];
    const tags = await prisma.linkTag.findMany({
      where: { id: { in: uniqueTagIds }, workspaceId: data.workspaceId },
    });
    if (tags.length !== uniqueTagIds.length) {
      throw new Error("One or more tags not found or not in the same workspace");
    }
  }

  // Create link with optional tag assignments in a transaction
  const link = await prisma.$transaction(async tx => {
    const createdLink = await tx.link.create({
      data: {
        domain: data.domain,
        key,
        url: data.url,
        shortLink,
        title: data.title || null,
        description: data.description || null,
        image: data.image || null,
        utmSource: data.utmSource || null,
        utmMedium: data.utmMedium || null,
        utmCampaign: data.utmCampaign || null,
        utmTerm: data.utmTerm || null,
        utmContent: data.utmContent || null,
        expiresAt: data.expiresAt || null,
        expiredUrl: data.expiredUrl || null,
        password: data.password ? await hashPassword(data.password) : null,
        proxy: data.proxy ?? false,
        publicStats: data.publicStats ?? false,
        rewrite: data.rewrite ?? false,
        doIndex: data.doIndex ?? false,
        video: data.video ?? null,
        externalId: data.externalId ?? null,
        tenantId: data.tenantId ?? null,
        ref: data.ref ?? null,
        ios: data.ios || null,
        android: data.android || null,
        geo: data.geo || undefined,
        trackConversion: data.trackConversion ?? false,
        testVariants: data.testVariants || undefined,
        testStartedAt: data.testVariants ? new Date() : null,
        folderId: data.folderId || null,
        workspaceId: data.workspaceId,
        userId: data.userId,
      },
    });

    // Create tag assignments if tagIds provided
    if (data.tagIds && data.tagIds.length > 0) {
      const uniqueTagIds = [...new Set(data.tagIds)];
      await Promise.all(
        uniqueTagIds.map(tagId =>
          tx.linkTagAssignment.create({
            data: {
              linkId: createdLink.id,
              tagId,
            },
          })
        )
      );
    }

    return createdLink;
  });

  return link;
}
