import { NextRequest, NextResponse } from "next/server";
import { getLinkByDomainKey } from "@cms/database/link";

/**
 * Internal API route for Edge Runtime to get link data
 * This route runs in Node.js runtime and can use Prisma
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get("domain");
    const key = searchParams.get("key");

    if (!domain || !key) {
      return NextResponse.json({ error: "Missing domain or key parameter" }, { status: 400 });
    }

    // Verify this is an internal request (optional security check)
    const internalSecret = request.headers.get("x-internal-secret");
    if (internalSecret !== process.env.INTERNAL_API_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const link = await getLinkByDomainKey(domain, key);

    if (!link) {
      return NextResponse.json({ link: null }, { status: 200 });
    }

    return NextResponse.json({ link }, { status: 200 });
  } catch (error) {
    console.error("Error in get-link API route:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
