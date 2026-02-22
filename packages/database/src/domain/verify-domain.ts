/**
 * @cms/database - Verify Domain
 */

import { prisma } from "../index";
import type { DomainVerificationStatus } from "./types";
import { DNS_A_RECORD_VALUE, DNS_CNAME_VALUE } from "./constants";
import { getDomainStatusFromVercel, getDomainConfigFromVercel } from "./vercel-api";

/**
 * Determine whether a domain slug is an apex domain (no subdomain).
 * e.g. "example.com" -> true, "links.example.com" -> false
 */
function isApexDomain(slug: string): boolean {
  return slug.split(".").length === 2;
}

/**
 * Verify a domain by checking its status with Vercel, updating the DB,
 * and returning DNS instructions.
 */
export async function verifyDomain(slug: string): Promise<DomainVerificationStatus> {
  // Fetch status and config from Vercel in parallel
  const [status, config] = await Promise.all([getDomainStatusFromVercel(slug), getDomainConfigFromVercel(slug)]);

  // Update domain record in database
  await prisma.domain.update({
    where: { slug },
    data: {
      verified: status.verified,
      lastChecked: new Date(),
    },
  });

  // Determine DNS instructions based on apex vs subdomain
  const apex = isApexDomain(slug);

  return {
    slug,
    verified: status.verified,
    misconfigured: config.misconfigured,
    conflicts: config.conflicts,
    dnsType: apex ? "A" : "CNAME",
    dnsName: apex ? "@" : slug.split(".")[0]!,
    dnsValue: apex ? DNS_A_RECORD_VALUE : DNS_CNAME_VALUE,
  };
}
