import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { createLink } from "@cms/database";
import { bulkCreateSchema } from "@/lib/validations/link";

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId, userId } = authenticatedUser;

    const body = await request.json();
    const parsed = bulkCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const results = await Promise.allSettled(
      parsed.data.links.map(linkData => {
        const { expiresAt: expiresAtStr, folderId, ...rest } = linkData;
        return createLink({
          ...rest,
          expiresAt: expiresAtStr ? new Date(expiresAtStr) : undefined,
          folderId: folderId ?? undefined,
          workspaceId,
          userId,
        });
      })
    );

    const created: unknown[] = [];
    const errors: { index: number; message: string }[] = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        created.push(result.value);
      } else {
        errors.push({
          index,
          message: result.reason instanceof Error ? result.reason.message : "Failed to create link",
        });
      }
    });

    return NextResponse.json({
      success: true,
      data: { created, errors },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to bulk create links";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
