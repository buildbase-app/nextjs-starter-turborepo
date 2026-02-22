import { prisma } from "../index";

export async function listLeadEvents(workspaceId: string, options?: { linkId?: string; limit?: number }) {
  return prisma.leadEvent.findMany({
    where: {
      workspaceId,
      ...(options?.linkId ? { linkId: options.linkId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: options?.limit ?? 100,
  });
}
