import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getRegisteredDomain, updateRegisteredDomain } from "@cms/database";

interface RouteParams {
  params: Promise<{ domain: string }>;
}

/**
 * PATCH /api/registered-domains/[domain] - Update registered domain config
 */
async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const { domain } = await params;
    const decodedDomain = decodeURIComponent(domain);

    const existing = await getRegisteredDomain(decodedDomain);
    if (!existing) {
      return NextResponse.json({ success: false, message: "Registered domain not found" }, { status: 404 });
    }

    const body = await request.json();
    const updated = await updateRegisteredDomain(decodedDomain, {
      isDefault: body.isDefault,
      isBlocked: body.isBlocked,
      reservedKeys: body.reservedKeys,
      blockedKeys: body.blockedKeys,
      premiumKeys: body.premiumKeys,
      allowedKeyPrefixes: body.allowedKeyPrefixes,
      blockedExtensions: body.blockedExtensions,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update registered domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN]);
