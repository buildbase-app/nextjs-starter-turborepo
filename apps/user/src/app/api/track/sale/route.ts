import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { upsertCustomer, createSaleEvent, prisma } from "@cms/database";
import { defaultCacheService } from "@cms/cache/factory";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";
import { RATE_LIMIT_CONFIGS } from "@cms/cache/factory";

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const body = await request.json();
    const {
      clickId,
      linkId,
      customerId: externalCustomerId,
      customerName,
      customerEmail,
      customerAvatar,
      eventName,
      amount,
      currency,
      metadata,
    } = body;

    if (!linkId || !externalCustomerId || amount === undefined) {
      return NextResponse.json(
        { success: false, message: "linkId, customerId, and amount are required" },
        { status: 400 }
      );
    }

    const saleAmount = Math.round(amount);

    // Sale deduplication: prevent duplicate sale events from same click + customer
    if (clickId) {
      const dedupKey = `sale:dedup:${linkId}:${externalCustomerId}:${clickId}`;
      try {
        const isNew = await defaultCacheService.setnx(dedupKey, "1", { ttl: 604800 }); // 7-day TTL
        if (!isNew) {
          return NextResponse.json({ success: false, message: "Duplicate sale event" }, { status: 409 });
        }
      } catch {
        // Cache failure is non-fatal, proceed
      }
    }

    // Check if customer exists before upsert to determine if newly created
    const existingCustomer = await prisma.customer.findUnique({
      where: {
        workspaceId_externalId: {
          workspaceId: authenticatedUser.workspaceId,
          externalId: externalCustomerId,
        },
      },
      select: { id: true },
    });

    const customer = await upsertCustomer({
      externalId: externalCustomerId,
      name: customerName,
      email: customerEmail,
      avatar: customerAvatar,
      workspaceId: authenticatedUser.workspaceId,
    });

    // Dispatch customer.created webhook if newly created
    if (!existingCustomer) {
      import("@/lib/webhooks/dispatch").then(({ dispatchWebhook }) => {
        dispatchWebhook("customer.created", authenticatedUser.workspaceId!, { customer }).catch(() => {});
      });
    }

    const sale = await createSaleEvent({
      clickId,
      linkId,
      customerId: customer.id,
      workspaceId: authenticatedUser.workspaceId,
      eventName,
      amount: saleAmount,
      currency,
      metadata,
    });

    // Increment sale counters on Link and Customer
    await Promise.allSettled([
      prisma.link.update({
        where: { id: linkId },
        data: { sales: { increment: 1 }, saleAmount: { increment: saleAmount } },
      }),
      prisma.customer.update({
        where: { id: customer.id },
        data: { sales: { increment: 1 }, saleAmount: { increment: saleAmount } },
      }),
    ]);

    // Dispatch webhook for sale.created
    import("@/lib/webhooks/dispatch").then(({ dispatchWebhook }) => {
      dispatchWebhook("sale.created", authenticatedUser.workspaceId!, { sale, customer }).catch(() => {});
    });

    return NextResponse.json({ success: true, data: sale });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to track sale";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

const rateLimitedPOST = async (request: NextRequest, ...args: any[]): Promise<NextResponse> => {
  const response = await applyRateLimit(request, handlePOST, { config: RATE_LIMIT_CONFIGS.API }, ...args);
  return response as NextResponse;
};
export const POST = withPermissionCheck(rateLimitedPOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
