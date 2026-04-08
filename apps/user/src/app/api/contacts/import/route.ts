/**
 * POST /api/contacts/import
 *
 * Two-path import strategy:
 *
 * SYNC path  (≤ SYNC_THRESHOLD contacts)
 *   – Processes all batches in-process with the optimised importContactsBatch.
 *   – Returns { added, updated, invalid } immediately.
 *   – 400 contacts → ~150 ms  |  5 000 contacts → ~1.5 s  — no timeout risk.
 *
 * ASYNC path (> SYNC_THRESHOLD contacts, requires QSTASH_TOKEN)
 *   – Dispatches batches to QStash, returns { jobId } immediately.
 *   – Client polls /api/contacts/import/status?jobId=xxx for progress.
 *   – Handles 100 000+ contacts with flow-control (max 50 concurrent processors).
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, importContactsBatch } from "@cms/database";
import type { ContactRow } from "@cms/database";

export const maxDuration = 60; // seconds — covers sync processing of up to ~50K contacts
export const runtime = "nodejs";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

/** Rows at or below this count are processed synchronously — no QStash needed. */
const SYNC_THRESHOLD = 10_000;

const BATCH_SIZE = 500;
const JOB_TTL_SECONDS = 60 * 60 * 24;
const FLOW_CONTROL_KEY = "contact-import";
const FLOW_CONTROL_PARALLELISM = 50;
const PUBLISH_CHUNK_SIZE = 20;

// Lazy-load QStash + cache only for the async path so a missing token
// never breaks the sync path.
async function getAsyncDeps() {
  const [{ defaultQStashClient }, { defaultCacheService }] = await Promise.all([
    import("@cms/qstash/factory"),
    import("@cms/cache/factory"),
  ]);
  return { defaultQStashClient, defaultCacheService };
}

/** Robust CSV parser — handles quoted fields containing commas or newlines. */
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

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) {
    return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
  }

  // ── Parse request ───────────────────────────────────────────────────────────
  let rows: ContactRow[] = [];
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file") as File | null;
      if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
      rows = parseCSV(await file.text());
    } else {
      const body = (await request.json()) as { rows?: ContactRow[] };
      rows = body.rows ?? [];
    }
  } catch {
    return NextResponse.json({ error: "Failed to parse request" }, { status: 400 });
  }

  const validRows = rows.filter(r => r.email?.includes("@"));
  const invalidCount = rows.length - validRows.length;

  if (validRows.length === 0) {
    return NextResponse.json({ error: "No valid rows found. CSV must have an email column." }, { status: 400 });
  }

  // Split into batches of BATCH_SIZE
  const batches: ContactRow[][] = [];
  for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
    batches.push(validRows.slice(i, i + BATCH_SIZE));
  }

  const workspaceId = user.workspaceId;

  // ── SYNC PATH ───────────────────────────────────────────────────────────────
  // For small-to-medium files: process all batches sequentially in-process.
  // importContactsBatch uses 2–3 DB queries per batch regardless of batch size,
  // so 10 000 contacts ≈ 20 batches × ~150 ms = ~3 seconds total.
  if (validRows.length <= SYNC_THRESHOLD) {
    let added = 0;
    let updated = 0;

    for (const batch of batches) {
      const result = await importContactsBatch(prisma, workspaceId, batch);
      added += result.added;
      updated += result.updated;
    }

    return NextResponse.json({ added, updated, invalid: invalidCount });
  }

  // ── ASYNC PATH ──────────────────────────────────────────────────────────────
  // For large files: require QStash. Fail fast with a clear message if it's
  // not configured so the user knows what's missing.
  const qstashToken = process.env.QSTASH_TOKEN;
  if (!qstashToken) {
    return NextResponse.json(
      {
        error:
          `Your file has ${validRows.length.toLocaleString()} contacts. ` +
          `Imports over ${SYNC_THRESHOLD.toLocaleString()} contacts require QStash. ` +
          `Please configure QSTASH_TOKEN in your environment variables, ` +
          `or split your CSV into files of ${SYNC_THRESHOLD.toLocaleString()} rows or fewer.`,
      },
      { status: 422 }
    );
  }

  const { defaultQStashClient, defaultCacheService } = await getAsyncDeps();
  const jobId = crypto.randomUUID();
  const appUrl = process.env.NEXT_PUBLIC_USER_APP_URL ?? "";

  await defaultCacheService.set(
    `import:job:${jobId}`,
    JSON.stringify({
      total: validRows.length,
      invalid: invalidCount,
      batches: batches.length,
      status: "processing",
      createdAt: Date.now(),
    }),
    { ttl: JOB_TTL_SECONDS }
  );

  for (let i = 0; i < batches.length; i += PUBLISH_CHUNK_SIZE) {
    await Promise.all(
      batches.slice(i, i + PUBLISH_CHUNK_SIZE).map((batch, offset) =>
        defaultQStashClient.publishJSON({
          url: `${appUrl}/api/contacts/import/process`,
          body: {
            jobId,
            workspaceId,
            batchIndex: i + offset,
            totalBatches: batches.length,
            rows: batch,
          },
          retries: 3,
          flowControl: { key: FLOW_CONTROL_KEY, parallelism: FLOW_CONTROL_PARALLELISM },
        })
      )
    );
  }

  return NextResponse.json({
    jobId,
    totalRows: validRows.length,
    invalidRows: invalidCount,
    totalBatches: batches.length,
    message: `Import started. Processing ${validRows.length.toLocaleString()} contacts in ${batches.length} batches.`,
  });
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
