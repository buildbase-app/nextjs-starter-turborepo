import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { upsertCustomer, createLeadEvent } from "@cms/database";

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

    const customer = await upsertCustomer({
      externalId: externalCustomerId,
      name: customerName,
      email: customerEmail,
      avatar: customerAvatar,
      workspaceId: authenticatedUser.workspaceId,
    });

    const lead = await createLeadEvent({
      clickId,
      linkId,
      customerId: customer.id,
      workspaceId: authenticatedUser.workspaceId,
      eventName,
      metadata,
    });

    return NextResponse.json({ success: true, data: lead });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to track lead";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
