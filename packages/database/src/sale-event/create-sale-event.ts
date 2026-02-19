import { prisma } from "../index";
import type { CreateSaleEventInput } from "./types";

export async function createSaleEvent(data: CreateSaleEventInput) {
  return prisma.saleEvent.create({
    data: {
      clickId: data.clickId ?? null,
      linkId: data.linkId,
      customerId: data.customerId,
      workspaceId: data.workspaceId,
      eventName: data.eventName ?? "sale",
      amount: data.amount,
      currency: data.currency ?? "usd",
      metadata: (data.metadata as import("@prisma/client").Prisma.InputJsonValue) ?? undefined,
    },
  });
}
