import { prisma } from "../index";
import type { CreateActivityLogInput } from "./types";
import type { Prisma } from "@prisma/client";

export async function createActivityLog(input: CreateActivityLogInput) {
  return prisma.activityLog.create({
    data: {
      workspaceId: input.workspaceId,
      userId: input.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: (input.metadata as Prisma.InputJsonValue) ?? undefined,
    },
  });
}
