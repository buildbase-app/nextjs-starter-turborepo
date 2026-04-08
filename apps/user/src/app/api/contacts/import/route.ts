/**
 * POST /api/contacts/import
 * Parses a CSV file, splits it into batches, and dispatches each batch to
 * QStash for background processing. Returns a jobId immediately so the UI
 * can poll /api/contacts/import/status?jobId=xxx for progress.
 *
 * Supports 100 000+ contacts without timeout by never doing DB work here.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { defaultQStashClient } from "@cms/qstash/factory";
import { defaultCacheService } from "@cms/cache/factory";
import type { ContactRow } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

const BATCH_SIZE = 500;
const JOB_TTL_SECONDS = 60 * 60 * 24; // 24 h

/**
 * Max parallelism across ALL users importing at the same time.
 * 50 concurrent batch processors = ~150 concurrent MongoDB ops.
 * Safe for MongoDB Atlas M10+ (1,500 connection limit).
 * Increase for larger clusters; decrease if you see DB pressure.
 */
const FLOW_CONTROL_KEY = "contact-import";
const FLOW_CONTROL_PARALLELISM = 50;

/** Publish to QStash in chunks to avoid overwhelming the QStash API */
const PUBLISH_CHUNK_SIZE = 20;

/**
 * Robust CSV parser — handles quoted fields that contain commas or newlines.
 */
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
      } // escaped quote
      else if (ch === '"') {
        inQuotes = false;
      } // close quote
      else {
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
  // Last field / row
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
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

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

  // Filter obviously invalid rows early so count is accurate
  const validRows = rows.filter(r => r.email?.includes("@"));
  const invalidCount = rows.length - validRows.length;

  if (validRows.length === 0) {
    return NextResponse.json({ error: "No valid rows found. CSV must have an email column." }, { status: 400 });
  }

  // Split into batches
  const batches: ContactRow[][] = [];
  for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
    batches.push(validRows.slice(i, i + BATCH_SIZE));
  }

  const jobId = crypto.randomUUID();
  const appUrl = process.env.NEXT_PUBLIC_USER_APP_URL ?? "";

  // Store job metadata in cache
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

  // Dispatch batches to QStash in chunks to avoid overwhelming the QStash API.
  // flowControl ensures at most FLOW_CONTROL_PARALLELISM batches are processed
  // simultaneously across ALL users — protecting MongoDB from connection exhaustion.
  for (let i = 0; i < batches.length; i += PUBLISH_CHUNK_SIZE) {
    await Promise.all(
      batches.slice(i, i + PUBLISH_CHUNK_SIZE).map((batch, offset) =>
        defaultQStashClient.publishJSON({
          url: `${appUrl}/api/contacts/import/process`,
          body: {
            jobId,
            workspaceId: user.workspaceId,
            batchIndex: i + offset,
            totalBatches: batches.length,
            rows: batch,
          },
          retries: 3,
          flowControl: {
            key: FLOW_CONTROL_KEY,
            parallelism: FLOW_CONTROL_PARALLELISM,
          },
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
