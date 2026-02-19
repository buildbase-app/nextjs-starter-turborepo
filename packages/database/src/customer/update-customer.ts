import { prisma } from "../index";
import type { UpdateCustomerInput } from "./types";

export async function updateCustomer(id: string, workspaceId: string, data: UpdateCustomerInput) {
  const existing = await prisma.customer.findFirst({ where: { id, workspaceId } });
  if (!existing) throw new Error("Customer not found");

  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.avatar !== undefined) updateData.avatar = data.avatar;

  return prisma.customer.update({ where: { id }, data: updateData });
}
