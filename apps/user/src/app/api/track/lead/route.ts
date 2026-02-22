import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { upsertCustomer, createLeadEvent, prisma } from "@cms/database";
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
      metadata,
    } = body;

    if (!linkId || !externalCustomerId) {
      return NextResponse.json({ success: false, message: "linkId and customerId are required" }, { status: 400 });
    }

    // Lead deduplication: prevent duplicate leads from same click + customer
    if (clickId) {
      const dedupKey = `lead:dedup:${linkId}:${externalCustomerId}:${clickId}`;
      try {
        const isNew = await defaultCacheService.setnx(dedupKey, "1", { ttl: 604800 }); // 7-day TTL
        if (!isNew) {
          return NextResponse.json({ success: false, message: "Duplicate lead event" }, { status: 409 });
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

    const lead = await createLeadEvent({
      clickId,
      linkId,
      customerId: customer.id,
      workspaceId: authenticatedUser.workspaceId,
      eventName,
      metadata,
    });

    // Increment lead counters on Link and Customer
    await Promise.allSettled([
      prisma.link.update({
        where: { id: linkId },
        data: {
          leads: { increment: 1 },
          lastLeadAt: new Date(),
        },
      }),
      prisma.customer.update({
        where: { id: customer.id },
        data: { leads: { increment: 1 }, linkId, clickId },
      }),
    ]);

    // Dispatch webhook for lead.created
    import("@/lib/webhooks/dispatch").then(({ dispatchWebhook }) => {
      dispatchWebhook("lead.created", authenticatedUser.workspaceId!, { lead, customer }).catch(() => {});
    });

    return NextResponse.json({ success: true, data: lead });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to track lead";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

const rateLimitedPOST = async (request: NextRequest, ...args: any[]): Promise<NextResponse> => {
  const response = await applyRateLimit(request, handlePOST, { config: RATE_LIMIT_CONFIGS.API }, ...args);
  return response as NextResponse;
};
export const POST = withPermissionCheck(rateLimitedPOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
