/**
 * GET /api/contacts/import/status?jobId=xxx
 *
 * Returns the live progress of a background import job.
 * The processor writes progress to a single Redis key after every batch,
 * so this endpoint is a single-key read — no aggregation needed.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { defaultCacheService } from "@cms/cache/factory";

interface JobRecord {
  total: number;
  invalid?: number;
  totalBatches: number;
  status: "processing" | "done" | "error";
  processed: number;
  added: number;
  updated: number;
  progress?: number;
  createdAt?: number;
  updatedAt?: number;
}

async function handleGET(request: NextRequest): Promise<NextResponse> {
  const jobId = new URL(request.url).searchParams.get("jobId");
  if (!jobId) return NextResponse.json({ error: "jobId is required" }, { status: 400 });

  const raw = await defaultCacheService.get(`import:job:${jobId}`);
  if (!raw?.data) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const job = JSON.parse(raw.data as string) as JobRecord;

  const progress = job.progress ?? (job.total > 0 ? Math.min(100, Math.round((job.processed / job.total) * 100)) : 0);

  return NextResponse.json({
    jobId,
    status: job.status,
    total: job.total,
    processed: job.processed,
    added: job.added,
    updated: job.updated,
    invalid: job.invalid ?? 0,
    progress,
    totalBatches: job.totalBatches,
  });
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
