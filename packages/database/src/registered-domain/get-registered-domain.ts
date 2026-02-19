import { prisma } from "../index";
import type { RegisteredDomainDetails } from "./types";

export async function getRegisteredDomain(domain: string): Promise<RegisteredDomainDetails | null> {
  const record = await prisma.registeredDomain.findUnique({
    where: { domain },
  });
  if (!record) return null;
  return {
    id: record.id,
    domain: record.domain,
    isDefault: record.isDefault,
    isBlocked: record.isBlocked,
    reservedKeys: record.reservedKeys,
    blockedKeys: record.blockedKeys,
    premiumKeys: record.premiumKeys,
    allowedKeyPrefixes: record.allowedKeyPrefixes,
    blockedExtensions: record.blockedExtensions,
  };
}

export async function getOrCreateRegisteredDomain(domain: string): Promise<RegisteredDomainDetails> {
  const existing = await getRegisteredDomain(domain);
  if (existing) return existing;

  const record = await prisma.registeredDomain.create({
    data: { domain },
  });

  return {
    id: record.id,
    domain: record.domain,
    isDefault: record.isDefault,
    isBlocked: record.isBlocked,
    reservedKeys: record.reservedKeys,
    blockedKeys: record.blockedKeys,
    premiumKeys: record.premiumKeys,
    allowedKeyPrefixes: record.allowedKeyPrefixes,
    blockedExtensions: record.blockedExtensions,
  };
}
