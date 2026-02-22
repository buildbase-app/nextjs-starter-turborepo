/**
 * @cms/database - Create Domain
 */

import { prisma } from "../index";
import type { Domain } from "@prisma/client";
import type { CreateDomainInput } from "./types";
import { DEFAULT_DOMAIN, DOMAIN_SLUG_PATTERN, MAX_DOMAIN_LENGTH } from "./constants";
import { addDomainToVercel } from "./vercel-api";

/**
 * Validate domain slug format
 */
function validateDomainSlug(slug: string): void {
  if (slug.length > MAX_DOMAIN_LENGTH) {
    throw new Error(`Domain name must be at most ${MAX_DOMAIN_LENGTH} characters`);
  }
  if (!DOMAIN_SLUG_PATTERN.test(slug)) {
    throw new Error("Invalid domain format. Must be a valid domain name (e.g. links.example.com)");
  }
}

/**
 * Create a new custom domain for a workspace
 */
export async function createDomain(data: CreateDomainInput): Promise<Domain> {
  const slug = data.slug.toLowerCase().trim();

  // Validate slug format
  validateDomainSlug(slug);

  // Block reserved default domain
  if (slug === DEFAULT_DOMAIN) {
    throw new Error(`"${DEFAULT_DOMAIN}" is a reserved domain and cannot be added`);
  }

  // Check global uniqueness (slug is @unique across all workspaces)
  const existing = await prisma.domain.findUnique({
    where: { slug },
  });

  if (existing) {
    throw new Error(`Domain "${slug}" is already registered`);
  }

  // Register domain with Vercel
  await addDomainToVercel(slug);

  // Create domain record in database
  return prisma.domain.create({
    data: {
      slug,
      workspaceId: data.workspaceId,
      placeholder: data.placeholder ?? null,
      expiredUrl: data.expiredUrl ?? null,
      notFoundUrl: data.notFoundUrl ?? null,
    },
  });
}
