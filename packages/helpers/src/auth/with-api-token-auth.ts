import { NextRequest, NextResponse } from "next/server";
import { getWorkspaceByApiToken, prisma } from "@cms/database";

export interface ApiTokenAuthContext {
  workspaceId: string;
  scopes: string[];
  /** userId of the person who created this token — use as the actor for DB operations */
  createdBy: string;
}

/**
 * Higher-order function to wrap API route handlers with API token authentication.
 *
 * Reads `Authorization: Bearer <token>` from the request header,
 * hashes it, and looks it up in the database.
 *
 * Also enforces:
 * - Token exists and is not expired
 * - The workspace has the `apiAccess` feature flag enabled
 * - (Optionally) the token carries the required scope
 *
 * Attaches `apiTokenContext` to the request object.
 *
 * @example
 * ```typescript
 * async function handleGET(req: NextRequest) {
 *   const ctx = (req as any).apiTokenContext as ApiTokenAuthContext;
 *   // ctx.workspaceId, ctx.scopes
 * }
 * export const GET = withApiTokenAuth(handleGET, "links:read");
 * ```
 */
export function withApiTokenAuth<T extends any[]>(
  handler: (request: NextRequest, ...args: T) => Promise<NextResponse>,
  requiredScope?: string
): (request: NextRequest, ...args: T) => Promise<NextResponse> {
  return async (request: NextRequest, ...args: T): Promise<NextResponse> => {
    // 1. Extract Bearer token
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          message: "Missing or malformed Authorization header. Expected: Bearer <token>",
        },
        { status: 401 }
      );
    }

    const rawToken = authHeader.slice(7).trim();
    if (!rawToken) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: "API token is empty" },
        { status: 401 }
      );
    }

    // 2. Look up token (hashes internally, also checks expiry)
    let tokenCtx: { workspaceId: string; scopes: string[] } | null = null;
    try {
      tokenCtx = await getWorkspaceByApiToken(rawToken);
    } catch {
      return NextResponse.json(
        { success: false, error: "Internal Server Error", message: "Failed to validate API token" },
        { status: 500 }
      );
    }

    if (!tokenCtx) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: "Invalid or expired API token" },
        { status: 401 }
      );
    }

    // 3. Scope check
    if (requiredScope && !tokenCtx.scopes.includes(requiredScope)) {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden",
          message: `This token does not have the required scope: ${requiredScope}`,
        },
        { status: 403 }
      );
    }

    // 4. apiAccess feature flag
    try {
      const workspace = await prisma.workspace.findUnique({
        where: { id: tokenCtx.workspaceId },
        select: { featureFlags: true },
      });

      if (!workspace) {
        return NextResponse.json(
          { success: false, error: "Not Found", message: "Workspace not found" },
          { status: 404 }
        );
      }

      const flags = (workspace.featureFlags as Record<string, boolean> | null) ?? {};
      if (!flags["apiAccess"]) {
        return NextResponse.json(
          {
            success: false,
            error: "Forbidden",
            message:
              "API access is not enabled for this workspace. Enable the `apiAccess` feature flag in workspace settings.",
          },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { success: false, error: "Internal Server Error", message: "Failed to check workspace permissions" },
        { status: 500 }
      );
    }

    // 5. Attach context and pass through
    (request as any).apiTokenContext = tokenCtx as ApiTokenAuthContext;
    return handler(request, ...args);
  };
}
