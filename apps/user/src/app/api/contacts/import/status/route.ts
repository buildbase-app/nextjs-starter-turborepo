/**
 * GET /api/contacts/import/status?jobId=xxx
 * Returns current progress of a background import job.
 * Uses Redis MGET to read all batch results in a single round-trip,
 * safe for jobs with hundreds of batches and many concurrent pollers.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { defaultCacheService } from "@cms/cache/factory";

async function handleGET(request: NextRequest): Promise<NextResponse> {
  const jobId = new URL(request.url).searchParams.get("jobId");
  if (!jobId) return NextResponse.json({ error: "jobId is required" }, { status: 400 });

  // Read job metadata
  const metaRaw = await defaultCacheService.get(`import:job:${jobId}`);
  if (!metaRaw?.data) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const meta = JSON.parse(metaRaw.data as string) as {
    total: number;
    invalid: number;
    batches: number;
    status: "processing" | "done";
    createdAt: number;
  };

  // Read ALL batch results in a single Redis MGET round-trip
  const batchKeys = Array.from({ length: meta.batches }, (_, i) => `import:job:${jobId}:batch:${i}`);
  const batchValues = await defaultCacheService.mget<string>(batchKeys);

  let processed = 0;
  let added = 0;
  let updated = 0;
  let batchInvalid = 0;
  let completedBatches = 0;

  for (const raw of batchValues) {
    if (raw) {
      const b = JSON.parse(raw) as { added: number; updated: number; invalid: number; processed: number };
      added += b.added;
      updated += b.updated;
      batchInvalid += b.invalid;
      processed += b.processed;
      completedBatches++;
    }
  }

  const isDone = meta.status === "done" || completedBatches >= meta.batches;
  const progress = meta.total > 0 ? Math.min(100, Math.round((processed / meta.total) * 100)) : 0;

  return NextResponse.json({
    jobId,
    status: isDone ? "done" : "processing",
    total: meta.total,
    processed,
    added,
    updated,
    invalid: meta.invalid + batchInvalid,
    progress,
    completedBatches,
    totalBatches: meta.batches,
  });
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
