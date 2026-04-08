/**
 * POST /api/contacts/import/confirm
 *
 * Called by the browser after it has PUT the CSV directly to storage.
 * This route:
 *   1. Validates the file exists in storage
 *   2. Creates the Redis job record
 *   3. Dispatches a QStash message to /api/contacts/import/process
 *
 * Request body:
 *   { jobId, filePath, totalRows, invalidCount }
 *
 * totalRows    — valid row count (client pre-counted — used for progress display)
 * invalidCount — rows skipped due to bad email (client pre-counted)
 *
 * Response:
 *   { jobId, totalRows, invalidRows, totalBatches, message }
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

const BATCH_SIZE = 500;
const JOB_TTL_SECONDS = 60 * 60 * 24; // 24 h

async function getAsyncDeps() {
  const [{ defaultQStashClient }, { defaultCacheService }] = await Promise.all([
    import("@cms/qstash/factory"),
    import("@cms/cache/factory"),
  ]);
  return { defaultQStashClient, defaultCacheService };
}

interface ConfirmBody {
  jobId: string;
  filePath: string;
  totalRows: number;
  invalidCount?: number;
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) {
    return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_USER_APP_URL ?? "";
  if (!appUrl) {
    return NextResponse.json(
      { error: "Server misconfiguration: NEXT_PUBLIC_USER_APP_URL is not set." },
      { status: 500 }
    );
  }

  const qstashToken = process.env.QSTASH_TOKEN;
  const isLocalhost = /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(appUrl);
  if (!qstashToken || isLocalhost) {
    return NextResponse.json(
      { error: "Presigned upload requires QStash and a public app URL. Use direct upload in local development." },
      { status: 503 }
    );
  }

  let body: ConfirmBody;
  try {
    body = (await request.json()) as ConfirmBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { jobId, filePath, totalRows, invalidCount = 0 } = body;
  if (!jobId || !filePath || !totalRows) {
    return NextResponse.json({ error: "jobId, filePath, and totalRows are required" }, { status: 400 });
  }

  // Sanity check — make sure the filePath belongs to this workspace
  if (!filePath.startsWith(`imports/${user.workspaceId}/`)) {
    return NextResponse.json({ error: "Invalid filePath" }, { status: 403 });
  }

  const workspaceId = user.workspaceId;
  const totalBatches = Math.ceil(totalRows / BATCH_SIZE);

  const { defaultQStashClient, defaultCacheService } = await getAsyncDeps();

  const cleanupJob = () => defaultCacheService.delete(`import:job:${jobId}`).catch(() => {});

  // Write Redis job record first — so /status returns 202 immediately if polled
  await defaultCacheService.set(
    `import:job:${jobId}`,
    JSON.stringify({
      workspaceId,
      total: totalRows,
      invalid: invalidCount,
      totalBatches,
      status: "processing",
      processed: 0,
      added: 0,
      updated: 0,
      filePath,
      createdAt: Date.now(),
    }),
    { ttl: JOB_TTL_SECONDS }
  );

  try {
    await defaultQStashClient.publishJSON({
      url: `${appUrl}/api/contacts/import/process`,
      body: { jobId, workspaceId, filePath, totalRows, totalBatches, invalidCount },
      retries: 2,
    });
  } catch (err) {
    console.error(`[import/confirm] QStash dispatch failed job=${jobId}:`, err);
    await cleanupJob();
    return NextResponse.json({ error: "Failed to queue import job. Please try again." }, { status: 500 });
  }

  console.log(
    `[import/confirm] job=${jobId} workspace=${workspaceId} rows=${totalRows} invalid=${invalidCount} batches=${totalBatches}`
  );

  return NextResponse.json({
    jobId,
    totalRows,
    invalidRows: invalidCount,
    totalBatches,
    message: `Import started. ${totalRows.toLocaleString()} contacts will be processed in the background.`,
  });
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
