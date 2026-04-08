/**
 * POST /api/contacts/import/process
 * QStash webhook — processes one batch of contacts and stores the result in cache.
 * Called automatically by QStash for each batch dispatched from /api/contacts/import.
 */
import { NextRequest, NextResponse } from "next/server";
import { withQStashWebhook } from "@cms/qstash/middleware";
import { defaultCacheService } from "@cms/cache/factory";
import { prisma, importContactsBatch } from "@cms/database";
import type { ContactRow } from "@cms/database";

const JOB_TTL_SECONDS = 60 * 60 * 24; // 24 h

interface ProcessPayload {
  jobId: string;
  workspaceId: string;
  batchIndex: number;
  totalBatches: number;
  rows: ContactRow[];
}

async function handler(request: NextRequest): Promise<NextResponse> {
  let payload: ProcessPayload;
  try {
    payload = (await request.json()) as ProcessPayload;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { jobId, workspaceId, batchIndex, totalBatches, rows } = payload;

  if (!jobId || !workspaceId || !rows?.length) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const result = await importContactsBatch(prisma, workspaceId, rows);

    // Store per-batch result
    await defaultCacheService.set(
      `import:job:${jobId}:batch:${batchIndex}`,
      JSON.stringify({ ...result, processed: rows.length }),
      { ttl: JOB_TTL_SECONDS }
    );

    // Check if all batches are done by reading completed batch count
    // We do a best-effort check — the status route does the definitive aggregation
    const completedKey = `import:job:${jobId}:completed`;
    const completedRaw = await defaultCacheService.get(completedKey);
    const completed = (completedRaw?.data ? Number(completedRaw.data) : 0) + 1;
    await defaultCacheService.set(completedKey, String(completed), { ttl: JOB_TTL_SECONDS });

    if (completed >= totalBatches) {
      // Mark job as done
      const metaRaw = await defaultCacheService.get(`import:job:${jobId}`);
      if (metaRaw?.data) {
        const meta = JSON.parse(metaRaw.data as string) as Record<string, unknown>;
        await defaultCacheService.set(`import:job:${jobId}`, JSON.stringify({ ...meta, status: "done" }), {
          ttl: JOB_TTL_SECONDS,
        });
      }
    }

    return NextResponse.json({ ok: true, batchIndex, ...result });
  } catch (err) {
    console.error(`[import/process] batch ${batchIndex} of job ${jobId} failed:`, err);

    // Store error result so status endpoint can reflect it
    await defaultCacheService.set(
      `import:job:${jobId}:batch:${batchIndex}`,
      JSON.stringify({ added: 0, updated: 0, invalid: rows.length, processed: rows.length, error: true }),
      { ttl: JOB_TTL_SECONDS }
    );

    return NextResponse.json({ error: "Batch processing failed" }, { status: 500 });
  }
}

// allowWithoutAuth: true lets this work in local dev without QStash signing keys
export const POST = withQStashWebhook(handler, { allowWithoutAuth: true });
export const maxDuration = 60;
export const runtime = "nodejs";
