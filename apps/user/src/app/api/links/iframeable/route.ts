import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const url = searchParams.get("url");

    if (!url) {
      return NextResponse.json({ success: false, message: "url parameter is required" }, { status: 400 });
    }

    try {
      new URL(url);
    } catch {
      return NextResponse.json({ success: false, message: "Invalid URL" }, { status: 400 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    let iframeable = true;

    try {
      const response = await fetch(url, {
        method: "HEAD",
        signal: controller.signal,
        headers: {
          "User-Agent": "MakeTinyBot/1.0 (+https://maketiny.co)",
        },
      });

      // Check X-Frame-Options header
      const xFrameOptions = response.headers.get("x-frame-options");
      if (xFrameOptions) {
        const value = xFrameOptions.toLowerCase();
        if (value === "deny" || value === "sameorigin") {
          iframeable = false;
        }
      }

      // Check Content-Security-Policy frame-ancestors
      const csp = response.headers.get("content-security-policy");
      if (csp) {
        const frameAncestors = csp.match(/frame-ancestors\s+([^;]+)/i);
        if (frameAncestors && frameAncestors[1]) {
          const value = frameAncestors[1].trim().toLowerCase();
          if (value === "'none'" || value === "'self'") {
            iframeable = false;
          }
        }
      }
    } catch {
      iframeable = false;
    } finally {
      clearTimeout(timeout);
    }

    return NextResponse.json({ success: true, data: { iframeable } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to check iframeable status";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
