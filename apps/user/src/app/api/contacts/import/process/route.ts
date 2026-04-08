/**
 * POST /api/contacts/import/process
 *
 * QStash webhook — one message per import, processes all batches in this function.
 *
 * Payload shapes:
 *   Small (≤ 5 K rows)  → { jobId, workspaceId, rows, totalRows, totalBatches, invalidCount }
 *   Large (> 5 K rows)  → { jobId, workspaceId, filePath, totalRows, totalBatches, invalidCount }
 *
 * Redis write strategy — adaptive frequency to minimise cost without sacrificing UX:
 *   writeEvery = max(1, floor(totalBatches / 20))
 *   → always ≤ 20 intermediate writes + 1 final write, regardless of file size.
 *   Example: 200 batches (100 K contacts) → write every 10 batches = 21 total Redis writes.
 */
import { NextRequest, NextResponse } from "next/server";
import { withQStashWebhook } from "@cms/qstash/middleware";
import { defaultCacheService } from "@cms/cache/factory";
import { prisma, importContactsBatch } from "@cms/database";
import type { ContactRow } from "@cms/database";

export const maxDuration = 300; // 5 min — covers ~600 K contacts at ~150 ms/batch
export const runtime = "nodejs";

const BATCH_SIZE = 500;
const JOB_TTL_SECONDS = 60 * 60 * 24;

// Module-level — not recreated per invocation
const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((email ?? "").trim());

interface ProcessPayload {
  jobId: string;
  workspaceId: string;
  totalRows: number;
  totalBatches: number;
  invalidCount?: number; // rows without a valid email, pre-counted by upload route
  rows?: ContactRow[]; // small files: embedded directly
  filePath?: string; // large files: stored in object storage
}

async function readStoredFile(filePath: string): Promise<string> {
  const { getStorage } = await import("@cms/storage");
  const storage = await getStorage();

  if (storage.type === "local") {
    const { readFile } = await import("fs/promises");
    const { join } = await import("path");
    return readFile(join(process.env.LOCAL_STORAGE_PATH ?? "./uploads", filePath), "utf-8");
  }

  const url = await storage.getSignedUrl(filePath, { expiresInMinutes: 60, action: "read" });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Storage download failed: ${res.status}`);
  return res.text();
}

function parseCSV(text: string): ContactRow[] {
  const rows: string[][] = [];
  let cur = "";
  let inQuotes = false;
  let fields: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        fields.push(cur.trim());
        cur = "";
      } else if (ch === "\n" || (ch === "\r" && next === "\n")) {
        fields.push(cur.trim());
        if (fields.some(f => f)) rows.push(fields);
        fields = [];
        cur = "";
        if (ch === "\r") i++;
      } else {
        cur += ch;
      }
    }
  }
  fields.push(cur.trim());
  if (fields.some(f => f)) rows.push(fields);
  if (rows.length < 2) return [];

  const headers = (rows[0] ?? []).map(h => h.toLowerCase().replace(/^"|"$/g, ""));
  return rows.slice(1).map(cols => {
    const obj = headers.reduce<Record<string, string>>((acc, h, i) => {
      acc[h] = cols[i] ?? "";
      return acc;
    }, {});
    const { email, name, ...rest } = obj;
    return {
      email: email ?? "",
      name: name || undefined,
      metadata: Object.keys(rest).length ? (rest as Record<string, unknown>) : undefined,
    };
  });
}

function writeJob(
  jobId: string,
  data: {
    workspaceId: string; // must be preserved on every write — status endpoint ownership check depends on it
    total: number;
    invalid: number;
    totalBatches: number;
    status: "processing" | "done" | "error";
    processed: number;
    added: number;
    updated: number;
  }
) {
  return defaultCacheService.set(
    `import:job:${jobId}`,
    JSON.stringify({
      ...data,
      progress: data.total > 0 ? Math.min(100, Math.round((data.processed / data.total) * 100)) : 0,
      updatedAt: Date.now(),
    }),
    { ttl: JOB_TTL_SECONDS }
  );
}

async function handler(request: NextRequest): Promise<NextResponse> {
  let payload: ProcessPayload;
  try {
    payload = (await request.json()) as ProcessPayload;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { jobId, workspaceId, totalRows, totalBatches, invalidCount = 0 } = payload;
  if (!jobId || !workspaceId) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // ── Resolve rows ───────────────────────────────────────────────────────────
  let validRows: ContactRow[];

  // Shorthand so every writeJob call automatically carries workspaceId.
  // workspaceId must be preserved on every Redis write — the /status ownership
  // check reads it back and would silently pass anyone through if it's missing.
  const job = (patch: Omit<Parameters<typeof writeJob>[1], "workspaceId">) =>
    writeJob(jobId, { workspaceId, ...patch });

  if (payload.rows?.length) {
    validRows = payload.rows.filter(r => isValidEmail(r.email));
  } else if (payload.filePath) {
    try {
      validRows = parseCSV(await readStoredFile(payload.filePath)).filter(r => isValidEmail(r.email));
    } catch (err) {
      console.error(`[import/process] job ${jobId}: storage download failed`, err);
      await job({
        total: totalRows,
        invalid: invalidCount,
        totalBatches,
        status: "error",
        processed: 0,
        added: 0,
        updated: 0,
      });
      return NextResponse.json({ error: "Failed to download import file" }, { status: 500 });
    }
  } else {
    return NextResponse.json({ error: "Payload must include rows or filePath" }, { status: 400 });
  }

  if (validRows.length === 0) {
    await job({
      total: totalRows,
      invalid: invalidCount,
      totalBatches,
      status: "done",
      processed: 0,
      added: 0,
      updated: 0,
    });
    if (payload.filePath) await deleteFile(payload.filePath);
    return NextResponse.json({ ok: true, added: 0, updated: 0 });
  }

  // ── Adaptive write frequency ───────────────────────────────────────────────
  // Caps Redis writes at ~20 per job regardless of file size.
  // 200 batches (100 K contacts) → write every 10 = 21 total writes.
  // Always write at the end.
  const writeEvery = Math.max(1, Math.floor(totalBatches / 20));

  console.log(
    `[import/process] start job=${jobId} workspace=${workspaceId} rows=${validRows.length} batches=${totalBatches} writeEvery=${writeEvery}`
  );

  let processed = 0;
  let added = 0;
  let updated = 0;
  let batchIndex = 0;

  try {
    for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
      const result = await importContactsBatch(prisma, workspaceId, validRows.slice(i, i + BATCH_SIZE));
      added += result.added;
      updated += result.updated;
      processed += Math.min(BATCH_SIZE, validRows.length - i);
      batchIndex++;

      const isDone = i + BATCH_SIZE >= validRows.length;
      if (isDone || batchIndex % writeEvery === 0) {
        await job({
          total: totalRows,
          invalid: invalidCount,
          totalBatches,
          status: isDone ? "done" : "processing",
          processed,
          added,
          updated,
        });
      }
    }
  } catch (err) {
    console.error(`[import/process] job ${jobId}: processing error`, err);
    await job({ total: totalRows, invalid: invalidCount, totalBatches, status: "error", processed, added, updated });
    return NextResponse.json({ error: "Batch processing failed" }, { status: 500 });
  }

  console.log(
    `[import/process] done job=${jobId} workspace=${workspaceId} added=${added} updated=${updated} processed=${processed}`
  );
  if (payload.filePath) await deleteFile(payload.filePath);
  return NextResponse.json({ ok: true, jobId, added, updated, processed });
}

async function deleteFile(filePath: string) {
  try {
    const { getStorage } = await import("@cms/storage");
    await (await getStorage()).delete(filePath);
  } catch (err) {
    console.warn(`[import/process] Could not delete temp file ${filePath}:`, err);
  }
}

// allowWithoutAuth only in development — in production QStash signatures are always verified
export const POST = withQStashWebhook(handler, { allowWithoutAuth: process.env.NODE_ENV !== "production" });
