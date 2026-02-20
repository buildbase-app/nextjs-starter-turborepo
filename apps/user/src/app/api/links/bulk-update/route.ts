import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkById, updateLink } from "@cms/database";
import { bulkUpdateSchema } from "@/lib/validations/link";
import { invalidateLinkCache } from "@/lib/cache/link-cache";

async function handlePATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;

    const body = await request.json();
    const parsed = bulkUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { linkIds, data: updateData } = parsed.data;
    const { expiresAt: expiresAtStr, domain: _domain, ...rest } = updateData;

    const results = await Promise.allSettled(
      linkIds.map(async linkId => {
        const existingLink = await getLinkById(linkId, workspaceId);
        if (!existingLink) {
          throw new Error(`Link ${linkId} not found`);
        }

        const updated = await updateLink(linkId, workspaceId, {
          ...rest,
          expiresAt: expiresAtStr ? new Date(expiresAtStr) : expiresAtStr === null ? null : undefined,
        });

        // Invalidate cache
        invalidateLinkCache(existingLink.domain, existingLink.key).catch(() => {});

        return updated;
      })
    );

    const updated: unknown[] = [];
    const errors: { linkId: string; message: string }[] = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        updated.push(result.value);
      } else {
        const linkId = linkIds[index];
        if (linkId) {
          errors.push({
            linkId,
            message: result.reason instanceof Error ? result.reason.message : "Failed to update link",
          });
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: { updated, errors },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to bulk update links";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
