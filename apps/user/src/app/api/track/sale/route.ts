import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { upsertCustomer, createSaleEvent } from "@cms/database";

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

    const customer = await upsertCustomer({
      externalId: externalCustomerId,
      name: customerName,
      email: customerEmail,
      avatar: customerAvatar,
      workspaceId: authenticatedUser.workspaceId,
    });

    const sale = await createSaleEvent({
      clickId,
      linkId,
      customerId: customer.id,
      workspaceId: authenticatedUser.workspaceId,
      eventName,
      amount: Math.round(amount),
      currency,
      metadata,
    });

    return NextResponse.json({ success: true, data: sale });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to track sale";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
