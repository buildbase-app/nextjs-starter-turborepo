import { prisma } from "../index";
import type { CreateCustomerInput } from "./types";

export async function createCustomer(data: CreateCustomerInput) {
  return prisma.customer.create({
    data: {
      externalId: data.externalId,
      name: data.name ?? null,
      email: data.email ?? null,
      avatar: data.avatar ?? null,
      workspaceId: data.workspaceId,
    },
  });
}

export async function upsertCustomer(data: CreateCustomerInput) {
  return prisma.customer.upsert({
    where: {
      workspaceId_externalId: {
        workspaceId: data.workspaceId,
        externalId: data.externalId,
      },
    },
    create: {
      externalId: data.externalId,
      name: data.name ?? null,
      email: data.email ?? null,
      avatar: data.avatar ?? null,
      workspaceId: data.workspaceId,
    },
    update: {
      name: data.name ?? undefined,
      email: data.email ?? undefined,
      avatar: data.avatar ?? undefined,
    },
  });
}
