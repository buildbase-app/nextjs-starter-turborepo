import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { generateKey } from "@cms/shortlink";
import { prisma } from "@cms/database";

/**
 * GET /api/links/random?domain=... - Generate a random available key
 */
async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get("domain") || "mtiny.link";

    // Try up to 10 times to find an available key
    for (let i = 0; i < 10; i++) {
      const key = generateKey();
      const existing = await prisma.link.findUnique({
        where: { domain_key: { domain, key } },
        select: { id: true },
      });
      if (!existing) {
        return NextResponse.json({ success: true, data: { key } });
      }
    }

    return NextResponse.json(
      { success: false, message: "Could not generate a unique key. Please try again." },
      { status: 500 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to generate random key";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
