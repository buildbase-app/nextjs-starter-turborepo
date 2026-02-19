import { prisma } from "../index";

export async function updateRegisteredDomain(
  domain: string,
  data: {
    reservedKeys?: string[];
    blockedKeys?: string[];
    premiumKeys?: string[];
    allowedKeyPrefixes?: string[];
    blockedExtensions?: string[];
    isBlocked?: boolean;
  }
) {
  return prisma.registeredDomain.update({
    where: { domain },
    data,
  });
}
