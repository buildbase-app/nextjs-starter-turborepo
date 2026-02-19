import { prisma } from "../index";
import type { CustomerWithDetails } from "./types";

function transformCustomer(c: any): CustomerWithDetails {
  return {
    id: c.id,
    externalId: c.externalId,
    name: c.name,
    email: c.email,
    avatar: c.avatar,
    workspaceId: c.workspaceId,
    createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
    updatedAt: c.updatedAt instanceof Date ? c.updatedAt.toISOString() : c.updatedAt,
  };
}

export { transformCustomer };

export async function getCustomerById(id: string, workspaceId: string): Promise<CustomerWithDetails | null> {
  const customer = await prisma.customer.findFirst({ where: { id, workspaceId } });
  if (!customer) return null;
  return transformCustomer(customer);
}

export async function getCustomerByExternalId(
  externalId: string,
  workspaceId: string
): Promise<CustomerWithDetails | null> {
  const customer = await prisma.customer.findUnique({
    where: { workspaceId_externalId: { workspaceId, externalId } },
  });
  if (!customer) return null;
  return transformCustomer(customer);
}
