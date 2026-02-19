import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";
import { RATE_LIMIT_CONFIGS } from "@cms/cache/factory";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml"];

/**
 * POST /api/links/upload-image - Upload an image for link OG metadata
 * Accepts multipart/form-data with a "file" field.
 * Returns the uploaded image URL from the assets system.
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ success: false, message: "file is required" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, message: `Invalid file type. Allowed: ${ALLOWED_TYPES.join(", ")}` },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, message: "File size must be under 5MB" }, { status: 400 });
    }

    // Generate a unique filename
    const ext = file.name.split(".").pop() || "png";
    const filename = `link-og-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    // Try to use the assets service if available
    try {
      const { createAsset } = await import("@cms/database");
      const buffer = Buffer.from(await file.arrayBuffer());
      const base64 = buffer.toString("base64");
      const dataUrl = `data:${file.type};base64,${base64}`;

      const asset = await createAsset({
        name: filename,
        url: dataUrl,
        type: file.type,
        size: file.size,
        workspaceId: authenticatedUser.workspaceId,
      });

      return NextResponse.json({
        success: true,
        data: { url: asset.url, id: asset.id, filename },
      });
    } catch {
      // Assets service not available, return base64 data URL as fallback
      const buffer = Buffer.from(await file.arrayBuffer());
      const base64 = buffer.toString("base64");
      const dataUrl = `data:${file.type};base64,${base64}`;

      return NextResponse.json({
        success: true,
        data: { url: dataUrl, filename },
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to upload image";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

const rateLimitedPOST = (request: NextRequest, ...args: any[]) =>
  applyRateLimit(request, handlePOST, { config: RATE_LIMIT_CONFIGS.STRICT }, ...args);
export const POST = withPermissionCheck(rateLimitedPOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
