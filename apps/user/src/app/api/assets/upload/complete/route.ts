import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck, withPlanCheck, withQuotaCheck, PLAN_FEATURES, PLAN_QUOTAS } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getStorage } from "@cms/storage";
import { AssetsRepository } from "@cms/database/assets";

/**
 * POST /api/assets/upload/complete - Complete upload and create asset record
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }
    if (!authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "User ID not found" }, { status: 400 });
    }

    const { workspaceId, userId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }
    if (!userId) {
      return NextResponse.json({ success: false, message: "User ID not found" }, { status: 400 });
    }

    const body = await request.json();
    const { path, makePublic = false, filename, contentType, size, folderId } = body;

    if (!path) {
      return NextResponse.json({ success: false, message: "Missing required field: path" }, { status: 400 });
    }

    const storage = await getStorage();

    // Get file metadata from storage if not provided
    let finalFilename = filename;
    let finalContentType = contentType;
    let finalSize = size;

    if (!finalFilename || !finalContentType || !finalSize) {
      try {
        const metadata = await storage.getMetadata(path);
        finalFilename = finalFilename || path.split("/").pop() || "unknown";
        finalContentType = finalContentType || metadata.contentType || "application/octet-stream";
        finalSize = finalSize || metadata.size || 0;
      } catch {
        // Use defaults if metadata fetch fails
        finalFilename = finalFilename || path.split("/").pop() || "unknown";
        finalContentType = finalContentType || "application/octet-stream";
        finalSize = finalSize || 0;
      }
    }

    // Get or generate public URL
    let url = "";
    if (makePublic) {
      try {
        await storage.makePublic(path);
        const publicUrl = await storage.getPublicUrl(path);
        url = publicUrl || (await storage.getSignedUrl(path, { expiresInMinutes: 60 * 24 * 7 })); // 7 days
      } catch {
        // Generate URL manually if makePublic fails
        url = await storage.getSignedUrl(path, { expiresInMinutes: 60 * 24 * 7 }); // 7 days
      }
    } else {
      // For private assets, generate a signed URL
      url = await storage.getSignedUrl(path, { expiresInMinutes: 60 * 24 }); // 24 hours
    }

    // Create asset record
    const asset = await AssetsRepository.create({
      filename: finalFilename,
      path,
      url,
      size: finalSize,
      contentType: finalContentType,
      bucket: storage.bucket || "default",
      isPublic: makePublic,
      workspaceId,
      userId,
      folderId: folderId || undefined,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: asset.id,
        url: asset.url,
        path: asset.path,
        filename: asset.filename,
        contentType: asset.contentType,
        size: asset.size,
        isPublic: asset.isPublic,
      },
    });
  } catch (error) {
    console.error("Error completing upload:", error);
    return NextResponse.json({ success: false, message: "Failed to complete upload" }, { status: 500 });
  }
}

// POST: Allow admins and editors to complete asset uploads
// withPlanCheck — requires media-library feature gate
// withQuotaCheck — records media storage (MB) used after a successful upload
export const POST = withPermissionCheck(
  withPlanCheck(
    withQuotaCheck(handlePOST, {
      quotaSlug: PLAN_QUOTAS.MEDIA_STORAGE,
      // Record 1 MB unit per upload as a baseline; override quantity with actual
      // file size (in MB) if the upload size is available via req.clone().json().
      quantity: 1,
      source: "upload",
      allowOverage: true, // paid plans bill for storage overage; free plans block at quota limit
    }),
    {
      feature: PLAN_FEATURES.MEDIA_LIBRARY,
    }
  ),
  [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]
);
