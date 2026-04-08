/**
 * POST /api/contacts/import
 *
 * Single async path — QStash handles ALL imports regardless of file size.
 * The upload route does ZERO database calls and returns { jobId } in < 500 ms.
 * This avoids the MongoDB Atlas cold-start penalty (10-30 s on serverless)
 * that caused even small imports to appear to hang.
 *
 * Payload strategy (stays within QStash's 1 MB message limit):
 *   ≤ ROW_EMBED_LIMIT rows  → rows embedded directly in the QStash message body
 *   > ROW_EMBED_LIMIT rows  → CSV uploaded to storage; message carries the file path
 *
 * The processor (/api/contacts/import/process) handles both shapes, writes live
 * progress to Redis after each batch, and the client polls /api/contacts/import/status.
 *
 * Fallback (no QSTASH_TOKEN):
 *   Processes synchronously in-process so the app works without any config.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, importContactsBatch } from "@cms/database";
import type { ContactRow } from "@cms/database";

export const maxDuration = 60;
export const runtime = "nodejs";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

/**
 * Files at or below this row count have their rows embedded directly
 * in the QStash message body (~50–100 bytes/row → 5 000 rows ≈ 500 KB,
 * safely under QStash's 1 MB limit).
 */
const ROW_EMBED_LIMIT = 5_000;
const SYNC_FALLBACK_LIMIT = 10_000; // sync path when no QStash configured
const BATCH_SIZE = 500;
const JOB_TTL_SECONDS = 60 * 60 * 24; // 24 h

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

  // Trim whitespace so " email " and "email" both match
  const headers = (rows[0] ?? []).map(h => h.toLowerCase().trim().replace(/^"|"$/g, ""));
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

  // ── Parse request ──────────────────────────────────────────────────────────
  let csvText = "";
  let fileName = "import.csv";
  let rows: ContactRow[] = [];

  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file") as File | null;
      if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
      csvText = await file.text();
      fileName = file.name;
      rows = parseCSV(csvText);
    } else {
      const body = (await request.json()) as { rows?: ContactRow[] };
      rows = body.rows ?? [];
      // Serialise rows back to CSV so the storage path always has a non-empty
      // buffer to upload. Without this, csvText stays "" and the processor
      // downloads an empty file → job silently completes with 0 contacts.
      if (rows.length > 0) {
        const headerSet = new Set<string>(["email", "name"]);
        rows.forEach(r => Object.keys(r.metadata ?? {}).forEach(k => headerSet.add(k)));
        const headers = Array.from(headerSet);
        const lines = [
          headers.join(","),
          ...rows.map(r => {
            const meta = (r.metadata ?? {}) as Record<string, unknown>;
            return headers
              .map(h => {
                const v = h === "email" ? r.email : h === "name" ? (r.name ?? "") : String(meta[h] ?? "");
                return v.includes(",") || v.includes('"') ? `"${v.replace(/"/g, '""')}"` : v;
              })
              .join(",");
          }),
        ];
        csvText = lines.join("\n");
      }
    }
  } catch {
    return NextResponse.json({ error: "Failed to parse request" }, { status: 400 });
  }

  // Stricter email check — rejects "test@", "@test.com", "test@test" etc.
  const validRows = rows.filter(r => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((r.email ?? "").trim()));
  const invalidCount = rows.length - validRows.length;

  if (validRows.length === 0) {
    return NextResponse.json(
      { error: "No valid rows found. CSV must have an 'email' column with valid addresses." },
      { status: 400 }
    );
  }

  const workspaceId = user.workspaceId;
  const totalBatches = Math.ceil(validRows.length / BATCH_SIZE);

  // ── ASYNC PATH (QStash) ────────────────────────────────────────────────────
  // Zero DB calls here — the route just queues the work and returns instantly.
  // Skip QStash when the app URL is localhost — QStash rejects loopback callbacks.
  const qstashToken = process.env.QSTASH_TOKEN;
  const appUrl = process.env.NEXT_PUBLIC_USER_APP_URL ?? "";
  const isLocalhost = /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(appUrl);

  if (qstashToken && !isLocalhost) {
    // Fail fast — an empty appUrl produces a malformed QStash callback URL that
    // silently retries forever and leaves the job permanently stuck.
    if (!appUrl) {
      console.error("[import] NEXT_PUBLIC_USER_APP_URL is not configured");
      return NextResponse.json(
        { error: "Server misconfiguration: NEXT_PUBLIC_USER_APP_URL is not set." },
        { status: 500 }
      );
    }

    const jobId = crypto.randomUUID();

    const { defaultQStashClient, defaultCacheService } = await getAsyncDeps();

    // Helper — clean up Redis record if a later step fails so the client
    // never sees a permanently-stuck "processing" job.
    // delete() is a first-class method on the cache service — no ?. needed
    const cleanupJob = () => defaultCacheService.delete(`import:job:${jobId}`).catch(() => {});

    // QStash hard limit is 1 MB per message. We target 900 KB to leave headroom.
    const QSTASH_PAYLOAD_LIMIT = 900_000;

    // Candidate embed payload — built before the size check so we only serialise once
    const embedCandidate = {
      jobId,
      workspaceId,
      rows: validRows,
      totalRows: validRows.length,
      totalBatches,
      invalidCount,
    };
    const embedBytes = Buffer.byteLength(JSON.stringify(embedCandidate), "utf8");
    const useEmbed = validRows.length <= ROW_EMBED_LIMIT && embedBytes <= QSTASH_PAYLOAD_LIMIT;

    let messageBody: Record<string, unknown>;

    if (useEmbed) {
      // ── Small file: embed rows in message — no storage cost ──────────────
      // Write job record first so /status never returns 404 on an immediate poll.
      await defaultCacheService.set(
        `import:job:${jobId}`,
        JSON.stringify({
          workspaceId, // must be preserved — status endpoint ownership check reads it back
          total: validRows.length,
          invalid: invalidCount,
          totalBatches,
          status: "processing",
          processed: 0,
          added: 0,
          updated: 0,
          createdAt: Date.now(),
        }),
        { ttl: JOB_TTL_SECONDS }
      );
      messageBody = embedCandidate;
      console.log(
        `[import] start job=${jobId} workspace=${workspaceId} rows=${validRows.length} invalid=${invalidCount} mode=embed bytes=${embedBytes}`
      );
    } else {
      // ── Large file: upload to storage first ──────────────────────────────
      // Do NOT write the Redis record yet — a storage failure would leave a
      // stuck "processing" entry with no job to resolve it.
      let filePath: string;
      try {
        const { getStorage } = await import("@cms/storage");
        const storage = await getStorage();
        const result = await storage.upload(Buffer.from(csvText, "utf-8"), {
          path: `imports/${workspaceId}/${jobId}.csv`,
          contentType: "text/csv",
          metadata: { jobId, workspaceId, originalName: fileName },
        });
        filePath = result.path;
        console.log(`[import] stored job=${jobId} workspace=${workspaceId} rows=${validRows.length} path=${filePath}`);
      } catch (err) {
        console.error(`[import] storage upload failed job=${jobId}:`, err);
        return NextResponse.json(
          {
            error:
              `Your file has ${validRows.length.toLocaleString()} contacts. ` +
              `Files over ${ROW_EMBED_LIMIT.toLocaleString()} rows require storage (STORAGE_PROVIDER + credentials). ` +
              `Split your CSV into smaller files or configure storage.`,
          },
          { status: 500 }
        );
      }

      // Storage succeeded — now safe to create the job record.
      await defaultCacheService.set(
        `import:job:${jobId}`,
        JSON.stringify({
          workspaceId,
          total: validRows.length,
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
      messageBody = { jobId, workspaceId, filePath, totalRows: validRows.length, totalBatches, invalidCount };
      console.log(
        `[import] start job=${jobId} workspace=${workspaceId} rows=${validRows.length} invalid=${invalidCount} mode=storage`
      );
    }

    try {
      await defaultQStashClient.publishJSON({
        url: `${appUrl}/api/contacts/import/process`,
        body: messageBody,
        retries: 2,
      });
    } catch (err) {
      // QStash dispatch failed — remove the Redis record so the job doesn't
      // appear stuck. The user can retry the upload.
      console.error(`[import] QStash dispatch failed job=${jobId}:`, err);
      await cleanupJob();
      return NextResponse.json({ error: "Failed to queue import job. Please try again." }, { status: 500 });
    }

    return NextResponse.json({
      jobId,
      totalRows: validRows.length,
      invalidRows: invalidCount,
      totalBatches,
      message: `Import started. ${validRows.length.toLocaleString()} contacts will be processed in the background.`,
    });
  }

  // ── SYNC FALLBACK (no QStash configured) ──────────────────────────────────
  // Processes in-process — fine for development or small files.
  if (validRows.length > SYNC_FALLBACK_LIMIT) {
    return NextResponse.json(
      {
        error:
          `Your file has ${validRows.length.toLocaleString()} contacts. ` +
          `Imports over ${SYNC_FALLBACK_LIMIT.toLocaleString()} contacts require QSTASH_TOKEN to be configured. ` +
          `Please add it to your environment variables, ` +
          `or split your CSV into files of ${SYNC_FALLBACK_LIMIT.toLocaleString()} rows or fewer.`,
      },
      { status: 422 }
    );
  }

  let added = 0;
  let updated = 0;
  for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
    const result = await importContactsBatch(prisma, workspaceId, validRows.slice(i, i + BATCH_SIZE));
    added += result.added;
    updated += result.updated;
  }

  return NextResponse.json({ added, updated, invalid: invalidCount });
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
