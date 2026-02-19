import { prisma } from "../index";

export async function deleteCustomer(id: string, workspaceId: string): Promise<void> {
  const existing = await prisma.customer.findFirst({ where: { id, workspaceId } });
  if (!existing) throw new Error("Customer not found");
  await prisma.customer.delete({ where: { id } });
}
