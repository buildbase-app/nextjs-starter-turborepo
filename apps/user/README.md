# User App (`apps/user`)

The primary workspace-scoped Next.js app. Users log in here, manage their workspace, and interact with all plan-gated features. Runs on port **3101** in development.

---

## Development

```bash
pnpm dev       # from monorepo root, or
pnpm dev       # from apps/user
```

Open [http://localhost:3101](http://localhost:3101) with your browser.

---

## Subscription Model

**There is no free plan.** New workspaces start with `null` features/limits in the database and are blocked from all plan-gated operations until a paid subscription or trial is active.

### Workspace lifecycle

| Event                      | `workspace.features`   | `workspace.limits`     | Plan-gated routes  |
| -------------------------- | ---------------------- | ---------------------- | ------------------ |
| `workspace:created`        | `null`                 | `null`                 | All blocked — 403  |
| Trial / subscription start | Populated by Buildbase | Populated by Buildbase | Unblocked per plan |
| Subscription cancelled     | `{}` (empty)           | `{}` (empty)           | All blocked — 403  |

Trials (7 or 14 days) are configured in the Buildbase dashboard. They fire the same
`workspace:updated` event as a paid subscription — no code changes needed.

### Client-side note

Client hooks (`useFeatureGate`, `useLimitCheck`) read from Buildbase's live `planVersion`.
When there is no subscription, `planVersion` is `null` and these hooks are fail-open
on the client (UI shows features as enabled). The server always enforces correctly.
Add a subscription wall in your dashboard layout to surface the subscribe prompt:

```tsx
// apps/user/src/app/(dashboard)/layout.tsx
const { response } = useSubscriptionContext();
if (!response?.planVersion) {
  redirect("/billing");
}
```

---

## Plan Items

| Type    | Constant                      | Slug            | Controls                               |
| ------- | ----------------------------- | --------------- | -------------------------------------- |
| Feature | `PLAN_FEATURES.API_ACCESS`    | `api-access`    | API key creation + programmatic access |
| Feature | `PLAN_FEATURES.MEDIA_LIBRARY` | `media-library` | File upload + asset management         |
| Limit   | `PLAN_LIMITS.MAX_API_KEYS`    | `max-api-keys`  | Max active API keys (null = unlimited) |
| Quota   | `PLAN_QUOTAS.API_CALLS`       | `api-calls`     | Monthly API call budget (metered)      |
| Quota   | `PLAN_QUOTAS.MEDIA_STORAGE`   | `media-storage` | Storage in MB per billing period       |

See `PLAN_DESIGN.md` (repo root) for the full developer checklist and CLAUDE.md for the complete architectural playbook.

---

## Feature / Plan Gate Architecture

| Layer  | Tool                                                              | Import                                |
| ------ | ----------------------------------------------------------------- | ------------------------------------- |
| Server | `withPermissionCheck`, `withPlanCheck`, `withQuotaCheck`          | `@cms/helpers/auth`                   |
| Client | `useFeatureGate`, `useLimitCheck`, `FeatureGate`, `FeatureButton` | `@cms/sass-sdk`                       |
| Roles  | `WORKSPACE_ROLES`, `WhenWorkspaceRoles`                           | `@cms/database/user`, `@cms/sass-sdk` |

All plan slug constants are defined once in `packages/sass-sdk/src/plan-slugs.ts`.

---

## Key Directories

```
src/
  app/
    (dashboard)/          — Authenticated workspace pages
    api/
      auth/               — Auth, workspace, and session handlers
      v1/                 — Versioned API endpoints (API keys, etc.)
      saas/usage/         — Quota proxy routes (record, status, all)
  components/
    feature-gate/         — FeatureGate, FeatureButton, FeatureAccessDeniedDialog
    providers/            — SaaSProvider, AppProviders
  hooks/
    useSDKAuth.ts         — Workspace-role-aware auth hook (isAdmin, isEditor, isViewer)
    useInitWorkspace.ts   — Syncs workspaceId/workspaceRole from session on page load
  store/                  — Redux slice (user state, workspaceId, workspaceRole)
```

---

## Contact Import System

Bulk-import contacts from a CSV file. The system adapts to file size and available infrastructure — zero config required for local dev, fully async at scale in production.

### CSV format

```csv
email,name,company,city
alice@example.com,Alice Smith,Acme Corp,New York
bob@example.com,Bob Jones,Widget Co,London
```

- **`email`** column is required. Rows with invalid addresses are skipped and counted as `invalid`.
- **`name`** is optional.
- Any extra columns (`company`, `city`, …) are stored as `metadata` and available as `{{company}}` / `{{city}}` in email templates.

---

### How it works — three paths

#### Path 1 — Sync fallback (local dev, no QStash)

Used when `QSTASH_TOKEN` is not set **or** `NEXT_PUBLIC_USER_APP_URL` is a localhost address.

```
Browser  →  POST /api/contacts/import (multipart)
         ←  { added, updated, invalid }          (~3s for 500 rows)
```

The upload route processes all batches in-process and returns a single JSON result. No Redis, no background jobs.

---

#### Path 2 — QStash async (production, file ≤ 3.5 MB)

Used when `QSTASH_TOKEN` is set and the app URL is a public domain.

```
Browser  →  POST /api/contacts/import (multipart)
         ←  { jobId, totalRows, message }        (< 500 ms)

QStash   →  POST /api/contacts/import/process
            [processes batches, writes progress to Redis]

Browser  →  GET /api/contacts/import/status?jobId=xxx   (polls every 0.5–3s)
         ←  { status, progress, added, updated, invalid }
```

The upload route does **zero database calls** — it validates the CSV, writes one Redis key, and dispatches a QStash message. The client polls `/status` with exponential backoff (500 ms → 1 s → 2 s → cap 3 s) until `status === "done"`.

**Payload strategy inside QStash (stays under the 1 MB message limit):**

| File size                             | Strategy                                                           |
| ------------------------------------- | ------------------------------------------------------------------ |
| ≤ 5,000 rows **and** payload ≤ 900 KB | Rows embedded directly in the QStash message body                  |
| > 5,000 rows **or** payload > 900 KB  | CSV uploaded to storage first; message carries only the `filePath` |

---

#### Path 3 — Presigned upload (production, file > 3.5 MB)

Used automatically by the browser when `file.size > 3.5 MB`. Bypasses Vercel's 4.5 MB incoming request body limit entirely — the CSV never touches the Next.js server.

```
Browser  →  GET  /api/contacts/import/presign
         ←  { uploadUrl, filePath, jobId }

Browser  →  PUT  uploadUrl  (direct to GCS / S3, no Vercel in the path)
         ←  HTTP 200

Browser  →  POST /api/contacts/import/confirm
              { jobId, filePath, totalRows, invalidCount }
         ←  { jobId, totalRows, message }        (< 500 ms)

QStash   →  POST /api/contacts/import/process
            [downloads file from storage, processes batches, writes Redis]

Browser  →  GET /api/contacts/import/status?jobId=xxx   (polls)
         ←  { status, progress, added, updated, invalid }
```

The presigned URL is a 15-minute GCS/S3 signed PUT URL. After the browser PUT completes, `/confirm` creates the Redis job record and dispatches QStash exactly as in Path 2.

**Path 3 is only active when storage is configured** (`STORAGE_PROVIDER` + credentials). If `/presign` returns 503 (e.g. on localhost), the browser transparently falls back to Path 2 (direct multipart upload).

---

### Route reference

| Route                          | Method | Auth                  | Description                                                                                   |
| ------------------------------ | ------ | --------------------- | --------------------------------------------------------------------------------------------- |
| `/api/contacts/import`         | POST   | ADMIN, EDITOR         | Upload CSV (multipart or JSON). Returns `{jobId}` (async) or `{added,updated,invalid}` (sync) |
| `/api/contacts/import/presign` | GET    | ADMIN, EDITOR         | Generate a presigned PUT URL for large files                                                  |
| `/api/contacts/import/confirm` | POST   | ADMIN, EDITOR         | Confirm presigned upload completed → create Redis job + dispatch QStash                       |
| `/api/contacts/import/process` | POST   | QStash webhook        | Background processor — reads rows, batch-upserts to MongoDB, writes Redis progress            |
| `/api/contacts/import/status`  | GET    | ADMIN, EDITOR, VIEWER | Poll job progress by `jobId`                                                                  |

---

### Processor internals (`/api/contacts/import/process`)

- `maxDuration = 300` (5 min) — covers ~600 K contacts at ~150 ms/batch
- Batch size: 500 rows per MongoDB transaction
- Each batch: 1 `findMany` (existing emails) + 1 `createMany` (new) + parallel `update` (existing)
- **Adaptive Redis writes** — caps progress updates at ~21 writes regardless of file size:
  ```
  writeEvery = max(1, floor(totalBatches / 20))
  ```
  200 batches (100 K contacts) → write every 10th batch = 21 Redis writes total
- On completion, temp storage files are deleted automatically
- QStash signature verification is enforced in production; bypassed in development (`NODE_ENV !== "production"`)

---

### Required environment variables

```bash
# QStash (async path)
QSTASH_TOKEN=
QSTASH_URL=
QSTASH_CURRENT_SIGNING_KEY=
QSTASH_NEXT_SIGNING_KEY=

# Redis / Upstash (job progress)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Storage (presigned upload path, large files only)
STORAGE_PROVIDER=gcs            # or: s3 | local
# GCS:
GOOGLE_CLOUD_PROJECT_ID=
GOOGLE_CLOUD_CLIENT_EMAIL=
GOOGLE_CLOUD_PRIVATE_KEY=
GOOGLE_CLOUD_BUCKET_NAME=
# S3:
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
AWS_S3_BUCKET=

# App URL (must be a public domain in production for QStash callbacks)
NEXT_PUBLIC_USER_APP_URL=https://app.yourdomain.com
```

All three services (QStash, Redis, Storage) are **optional** — the app falls back to sync processing in local dev without any configuration.

---

### Capacity limits

| Scenario          | Limit                  | Notes                                    |
| ----------------- | ---------------------- | ---------------------------------------- |
| Sync fallback     | 10,000 rows            | Returns error above this; use QStash     |
| QStash embed      | 5,000 rows             | Larger files auto-switch to storage path |
| Vercel body limit | ~75,000 rows (~4.5 MB) | Presigned upload removes this limit      |
| QStash processor  | ~600,000 rows / 5 min  | Limited by `maxDuration = 300`           |
| Memory (1 GB Pro) | ~5 million rows        | Entire CSV parsed in-memory              |

---

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [QStash Documentation](https://upstash.com/docs/qstash/overall/getstarted)
- [Upstash Redis](https://upstash.com/docs/redis/overall/getstarted)
