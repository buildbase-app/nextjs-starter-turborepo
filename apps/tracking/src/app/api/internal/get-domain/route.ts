import { NextRequest, NextResponse } from "next/server";
import { getDomainBySlug } from "@cms/database/domain";

/**
 * Internal API route for Edge Runtime to get domain data
 * This route runs in Node.js runtime and can use Prisma
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    if (!slug) {
      return NextResponse.json({ error: "Missing slug parameter" }, { status: 400 });
    }

    // Verify this is an internal request (optional security check)
    const internalSecret = request.headers.get("x-internal-secret");
    if (internalSecret !== process.env.INTERNAL_API_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const domain = await getDomainBySlug(slug);

    if (!domain) {
      return NextResponse.json({ domain: null }, { status: 200 });
    }

    // Return domain - deepviewData is included in the domain object from getDomainBySlug
    // but may not be in the type, so we cast it
    return NextResponse.json(
      {
        domain: {
          ...domain,
          deepviewData: (domain as any).deepviewData ?? null,
        } as typeof domain & { deepviewData: unknown | null },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in get-domain API route:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
