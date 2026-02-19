import { prisma } from "../index";

export async function listSaleEvents(workspaceId: string, options?: { linkId?: string; limit?: number }) {
  return prisma.saleEvent.findMany({
    where: {
      workspaceId,
      ...(options?.linkId ? { linkId: options.linkId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: options?.limit ?? 100,
  });
}
