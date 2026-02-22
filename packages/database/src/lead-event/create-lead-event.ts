import { prisma } from "../index";
import type { CreateLeadEventInput } from "./types";

export async function createLeadEvent(data: CreateLeadEventInput) {
  return prisma.leadEvent.create({
    data: {
      clickId: data.clickId ?? null,
      linkId: data.linkId,
      customerId: data.customerId,
      workspaceId: data.workspaceId,
      eventName: data.eventName ?? "lead",
      metadata: (data.metadata as import("@prisma/client").Prisma.InputJsonValue) ?? undefined,
    },
  });
}
