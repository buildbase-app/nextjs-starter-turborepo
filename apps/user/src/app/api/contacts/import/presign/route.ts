/**
 * GET /api/contacts/import/presign?rows=N&contentType=text%2Fcsv
 *
 * Returns a presigned PUT URL so the browser can upload a CSV file directly
 * to GCS/S3 — bypassing Vercel's 4.5 MB incoming request body limit entirely.
 *
 * The client then calls POST /api/contacts/import/confirm once the upload
 * completes to create the Redis job and queue the QStash processor.
 *
 * Response:
 *   { uploadUrl, filePath, jobId }
 *
 * uploadUrl  — presigned PUT URL (valid 15 min)
 * filePath   — storage path to pass back in /confirm
 * jobId      — pre-allocated UUID for progress polling
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

const PRESIGN_TTL_MINUTES = 15;

async function handleGET(request: NextRequest): Promise<NextResponse> {
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) {
    return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_USER_APP_URL;
  if (!appUrl) {
    return NextResponse.json(
      { error: "Server misconfiguration: NEXT_PUBLIC_USER_APP_URL is not set." },
      { status: 500 }
    );
  }

  const { getStorage } = await import("@cms/storage");
  let storage: Awaited<ReturnType<typeof getStorage>>;
  try {
    storage = await getStorage();
  } catch (err) {
    console.error("[import/presign] storage init failed:", err);
    return NextResponse.json(
      { error: "Storage is not configured. Use direct upload for files under 4 MB." },
      { status: 503 }
    );
  }

  const jobId = crypto.randomUUID();
  const filePath = `imports/${user.workspaceId}/${jobId}.csv`;

  let uploadUrl: string;
  try {
    uploadUrl = await storage.getSignedUrl(filePath, {
      action: "write",
      contentType: "text/csv",
      expiresInMinutes: PRESIGN_TTL_MINUTES,
    });
  } catch (err) {
    console.error(`[import/presign] failed to generate signed URL job=${jobId}:`, err);
    return NextResponse.json({ error: "Could not generate upload URL. Check storage configuration." }, { status: 500 });
  }

  console.log(`[import/presign] job=${jobId} workspace=${user.workspaceId} ttl=${PRESIGN_TTL_MINUTES}m`);

  return NextResponse.json({ uploadUrl, filePath, jobId });
}

export const GET = withPermissionCheck(handleGET, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
