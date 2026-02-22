import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { createLink, getLinkByExternalId, updateLink, prisma } from "@cms/database";
import { createLinkSchema } from "@/lib/validations/link";

/**
 * PUT /api/links/upsert - Create or update a link by externalId
 */
async function handlePUT(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "Authentication required" }, { status: 400 });
    }

    const { workspaceId, userId } = authenticatedUser;
    const body = await request.json();
    const { externalId } = body;

    if (!externalId) {
      return NextResponse.json({ success: false, message: "externalId is required for upsert" }, { status: 400 });
    }

    // Check if link with this externalId already exists
    const existingLink = await getLinkByExternalId(externalId, workspaceId);

    if (existingLink) {
      // Update existing link
      const parsed = createLinkSchema.partial().safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
          { status: 400 }
        );
      }

      const { expiresAt: expiresAtStr, domain: _domain, ...updateData } = parsed.data;
      const link = await updateLink(existingLink.id, workspaceId, {
        ...updateData,
        expiresAt: expiresAtStr ? new Date(expiresAtStr) : undefined,
      });

      return NextResponse.json({ success: true, data: link, created: false });
    }

    // Create new link
    const parsed = createLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { expiresAt: expiresAtStr, folderId, ...rest } = parsed.data;
    const link = await createLink({
      ...rest,
      expiresAt: expiresAtStr ? new Date(expiresAtStr) : undefined,
      folderId: folderId ?? undefined,
      workspaceId,
      userId,
    });

    return NextResponse.json({ success: true, data: link, created: true }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to upsert link";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const PUT = withPermissionCheck(handlePUT, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
