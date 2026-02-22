import { prisma } from "../prisma";
import type { CreateFraudEventInput } from "./types";
import type { Prisma } from "@prisma/client";

export async function createFraudEvent(input: CreateFraudEventInput) {
  return prisma.fraudEvent.create({
    data: {
      linkId: input.linkId,
      workspaceId: input.workspaceId,
      type: input.type,
      ip: input.ip,
      userAgent: input.userAgent,
      referer: input.referer,
      country: input.country,
      reason: input.reason,
      metadata: (input.metadata as Prisma.InputJsonValue) ?? undefined,
    },
  });
}
