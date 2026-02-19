import { prisma } from "../index";

export async function updateRegisteredDomain(
  domain: string,
  data: {
    isDefault?: boolean;
    isBlocked?: boolean;
    reservedKeys?: string[];
    blockedKeys?: string[];
    premiumKeys?: string[];
    allowedKeyPrefixes?: string[];
    blockedExtensions?: string[];
  }
) {
  return prisma.registeredDomain.update({
    where: { domain },
    data,
  });
}
