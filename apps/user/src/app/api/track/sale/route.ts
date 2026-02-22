import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { upsertCustomer, createSaleEvent, prisma } from "@cms/database";
import { isFirstConversion } from "@cms/database";
import { defaultCacheService } from "@cms/cache/factory";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";
import { RATE_LIMIT_CONFIGS } from "@cms/cache/factory";
import { convertCurrency } from "@cms/shortlink";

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

    // Skip if amount is 0 or less
    if (amount <= 0) {
      return NextResponse.json({ success: false, message: "Sale amount must be greater than 0" }, { status: 400 });
    }

    // Convert currency to USD if not already USD
    const currencyCode = (currency || "usd").toLowerCase();
    let finalAmount = amount;
    let finalCurrency = currencyCode;

    if (currencyCode !== "usd") {
      try {
        const converted = await convertCurrency({
          currency: currencyCode,
          amount,
          cacheService: defaultCacheService,
        });
        finalAmount = converted.amount;
        finalCurrency = converted.currency;
      } catch (error) {
        // If conversion fails, log warning but proceed with original amount
        console.warn(`Currency conversion failed for ${currencyCode}:`, error);
        // Use original amount and currency
        finalAmount = Math.round(amount);
        finalCurrency = currencyCode;
      }
    } else {
      finalAmount = Math.round(amount);
    }

    const saleAmount = finalAmount;

    // Try to retrieve clickId data from cache if clickId is provided
    // This allows us to get click metadata even if analytics haven't been processed
    let clickData: any = null;
    if (clickId) {
      try {
        const cached = await defaultCacheService.get<{
          linkId: string;
          workspaceId: string;
          timestamp: string;
          country: string;
          device: string;
          browser: string;
          referer: string;
        }>(`clickIdCache:${clickId}`);
        clickData = cached.data;
      } catch {
        // Cache miss is fine, proceed without click data
      }
    }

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
      currency: finalCurrency,
      metadata,
    });

    // Check if this is a first conversion
    const firstConversion = isFirstConversion({
      customer: {
        sales: customer.sales,
        linkId: customer.linkId,
      },
      linkId,
    });

    // Increment sale counters on Link and Customer
    await Promise.allSettled([
      prisma.link.update({
        where: { id: linkId },
        data: {
          ...(firstConversion && {
            conversions: { increment: 1 },
            lastConversionAt: new Date(),
          }),
          sales: { increment: 1 },
          saleAmount: { increment: saleAmount },
        },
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
