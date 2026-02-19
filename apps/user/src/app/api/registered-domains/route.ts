import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getRegisteredDomain, getOrCreateRegisteredDomain, prisma } from "@cms/database";

/**
 * GET /api/registered-domains?domain=... - Get registered domain config
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get("domain");

    if (!domain) {
      return NextResponse.json({ success: false, message: "domain parameter is required" }, { status: 400 });
    }

    const config = await getRegisteredDomain(domain);
    if (!config) {
      return NextResponse.json({ success: true, data: null });
    }

    return NextResponse.json({ success: true, data: config });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get registered domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/registered-domains - Create or initialize a registered domain config
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { domain } = body;

    if (!domain || typeof domain !== "string") {
      return NextResponse.json({ success: false, message: "domain is required" }, { status: 400 });
    }

    const config = await getOrCreateRegisteredDomain(domain);
    return NextResponse.json({ success: true, data: config }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create registered domain";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);
