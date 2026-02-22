import { prisma } from "../index";
import type { CustomerWithDetails } from "./types";
import { transformCustomer } from "./get-customer";

export async function listCustomers(workspaceId: string, options?: { search?: string; page?: number; limit?: number }) {
  const page = options?.page ?? 1;
  const limit = Math.min(options?.limit ?? 50, 100);
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = { workspaceId };
  if (options?.search) {
    where.OR = [
      { name: { contains: options.search, mode: "insensitive" } },
      { email: { contains: options.search, mode: "insensitive" } },
      { externalId: { contains: options.search, mode: "insensitive" } },
    ];
  }

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit }),
    prisma.customer.count({ where }),
  ]);

  return {
    docs: customers.map(transformCustomer),
    totalDocs: total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
