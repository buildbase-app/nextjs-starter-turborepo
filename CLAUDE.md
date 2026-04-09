# Feature / Limit / Quota & RBAC — Developer Playbook

This document is the single reference for adding new features, plan limits, quotas, and role-based access controls to the app. Every entry point, every constant, and every pattern is documented here. Follow it exactly — no string literals, no skipped layers.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Three Gate Types Explained](#three-gate-types-explained)
3. [Key Files Map](#key-files-map)
4. [Adding a New FEATURE Flag](#adding-a-new-feature-flag)
5. [Adding a New LIMIT](#adding-a-new-limit)
6. [Adding a New QUOTA](#adding-a-new-quota)
7. [Adding Role-Based Access (RBAC)](#adding-role-based-access-rbac)
8. [Middleware Composition Rules](#middleware-composition-rules)
9. [Client UI Patterns](#client-ui-patterns)
10. [Error Response Contracts](#error-response-contracts)
11. [End-to-End Examples](#end-to-end-examples)
12. [Standards & Hard Rules](#standards--hard-rules)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  Buildbase Dashboard                                         │
│  Configure: features, limits, quotas per plan               │
└──────────────────────────┬──────────────────────────────────┘
                           │ webhook: subscription synced
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  workspace.features  { "api-access": true }                 │
│  workspace.limits    { "max-api-keys": 5 }                  │
│  (quotas stored in Buildbase, not in local DB)              │
└──────────────────────────┬──────────────────────────────────┘
                           │
           ┌───────────────┴───────────────┐
           ▼                               ▼
  SERVER LAYER                      CLIENT LAYER
  @cms/helpers/auth                 @cms/sass-sdk
  withPermissionCheck               useFeatureGate
  withPlanCheck                     useLimitCheck
  withQuotaCheck                    useServerQuotaStatus (secure proxy)
                                    WhenWorkspaceRoles
                                    FeatureGate
                                    FeatureButton
```

**Constants flow (single source of truth):**

```
packages/sass-sdk/src/plan-slugs.ts   ← define here only
         ↓ re-exported by
packages/helpers/src/auth/plan-slugs.ts  ← server imports from here
         ↓
apps/user API routes                  ← import from @cms/helpers/auth
apps/user client components           ← import from @cms/sass-sdk
```

---

## Three Gate Types Explained

| Type        | What it is                                        | Stored               | Enforced by (server)         | Checked by (client)                                                     |
| ----------- | ------------------------------------------------- | -------------------- | ---------------------------- | ----------------------------------------------------------------------- |
| **FEATURE** | Boolean: is this capability included in the plan? | `workspace.features` | `withPlanCheck({ feature })` | `useFeatureGate` / `FeatureGate` / `FeatureButton`                      |
| **LIMIT**   | Integer: max count of a resource (hard cap)       | `workspace.limits`   | `withPlanCheck({ limit })`   | `useLimitCheck`                                                         |
| **QUOTA**   | Metered usage counter (resets per billing period) | Buildbase (remote)   | `withQuotaCheck`             | `useServerQuotaStatus` (secure proxy) / `useFeatureGate({ quotaSlug })` |

---

## Key Files Map

```
packages/sass-sdk/src/plan-slugs.ts          Constants: PLAN_FEATURES, PLAN_LIMITS, PLAN_QUOTAS
packages/sass-sdk/src/index.ts               Re-exports plan-slugs and all SDK hooks/components
packages/sass-sdk/src/route-handlers.ts      Server-only factory fns (subpath import only — see §Quota)
packages/sass-sdk/src/hooks/useFeatureGate.ts  Hook: feature + quota combined gate
packages/sass-sdk/src/hooks/useLimitCheck.ts   Hook: hard-cap limit from plan
packages/sass-sdk/src/hooks/useUsage.ts        Hooks: useServerQuotaStatus, useServerRecordUsage, useServerAllQuotas
packages/sass-sdk/src/hooks/useSDKAuth.ts      Base auth hook + openWorkspaceSettings + openSubscriptionSettings

packages/helpers/src/auth/plan-slugs.ts      Re-exports from @cms/sass-sdk (server side)
packages/helpers/src/auth/with-permission-check.ts  WORKSPACE_ROLES middleware; sets req.dbWorkspaceId
packages/helpers/src/auth/with-plan-check.ts         Feature + limit middleware
packages/helpers/src/auth/with-quota-check.ts        Quota pre-check + post-record middleware
packages/helpers/src/auth/with-role-check.ts         APP_ROLES middleware (system-level, NOT workspace roles)
packages/helpers/src/auth/index.ts           Barrel: exports all middleware + constants

apps/user/src/hooks/useSDKAuth.ts            App-level wrapper — adds isAdmin, isEditor, isViewer
apps/user/src/hooks/useAppDialogManager.ts   Typed dialog manager for the user app (needed by FeatureButton)

apps/user/src/components/feature-gate/
  FeatureGate.tsx          Conditional render component
  FeatureButton.tsx        Feature-gated button with popover indicators
  FeatureAccessDeniedDialog.tsx  User-facing denial dialog (3 reasons)
  constants.ts             FEATURE_GATE_DIALOG_KEYS
  index.ts                 Barrel exports

apps/user/src/app/api/saas/usage/
  record/route.ts          Registers createRecordUsageHandler (quota proxy)
  status/route.ts          Registers createQuotaStatusHandler (quota proxy)
  all/route.ts             Registers createAllQuotasHandler (quota proxy)

apps/user/src/app/api/v1/api-keys/route.ts   Example: FEATURE + LIMIT
apps/user/src/app/api/assets/upload/complete/route.ts  Example: LIMIT + QUOTA
```

---

## Adding a New FEATURE Flag

A **feature** is a boolean gate: either a plan includes a capability or it doesn't. No counting involved.

**Example:** Adding a `"team-collaboration"` feature that only paid plans get.

### Step 1 — Register the constant

File: `packages/sass-sdk/src/plan-slugs.ts`

```typescript
export const PLAN_FEATURES = {
  API_ACCESS: "api-access",
  TEAM_COLLABORATION: "team-collaboration", // ← add here
} as const;
```

The slug string must exactly match what is configured in the Buildbase dashboard.

### Step 2 — Configure in Buildbase Dashboard

In the Buildbase dashboard, add the feature slug `"team-collaboration"` to the plans that should have it enabled. Free plans get `false`, paid plans get `true`. After syncing, `workspace.features` will contain `{ "team-collaboration": true/false }`.

### Step 3 — Enforce on the server (API route)

```typescript
import {
  withPermissionCheck,
  withPlanCheck,
  PLAN_FEATURES,
} from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  // your handler logic
}

export const POST = withPermissionCheck(
  withPlanCheck(handlePOST, {
    feature: PLAN_FEATURES.TEAM_COLLABORATION,
  }),
  [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]
);
```

Returns **403** with `{ error: "Feature Not Available", upgradeRequired: true }` if not included.

### Step 4 — Gate the UI (client)

**Option A — Wrap a section with `FeatureGate`:**

```tsx
import { PLAN_FEATURES } from "@cms/sass-sdk";
import { FeatureGate } from "@/components/feature-gate";

<FeatureGate
  featureSlug={PLAN_FEATURES.TEAM_COLLABORATION}
  fallback={<UpgradeBanner />}
>
  <TeamManagementPanel />
</FeatureGate>;
```

**Option B — Gate a button with `FeatureButton`:**

```tsx
import { PLAN_FEATURES } from "@cms/sass-sdk";
import { FeatureButton } from "@/components/feature-gate";

<FeatureButton
  featureSlug={PLAN_FEATURES.TEAM_COLLABORATION}
  featureName="Team Collaboration"
  hasPermission={isAdmin} // role check combined
  onExecute={handleInvite}
>
  <Plus className="mr-2 h-4 w-4" />
  Invite Member
</FeatureButton>;
```

**Option C — Use the hook directly:**

```tsx
import { useFeatureGate, FEATURE_STATES, PLAN_FEATURES } from "@cms/sass-sdk";

const { state, isAllowed } = useFeatureGate(PLAN_FEATURES.TEAM_COLLABORATION);
```

---

## Adding a New LIMIT

A **limit** is a hard integer ceiling on a resource count. When the count reaches the max, creation is blocked.

**Example:** Adding `"max-projects"` — workspaces can only have N projects based on their plan.

### Step 1 — Register the constant

File: `packages/sass-sdk/src/plan-slugs.ts`

```typescript
export const PLAN_LIMITS = {
  MAX_API_KEYS: "max-api-keys",
  MAX_ASSETS: "max-assets",
  MAX_PROJECTS: "max-projects", // ← add here
} as const;
```

### Step 2 — Configure in Buildbase Dashboard

Add `"max-projects"` to the limits for each plan (e.g. Free: `3`, Pro: `20`, Enterprise: `null` for unlimited). After syncing, `workspace.limits` will contain `{ "max-projects": 3 }`.

### Step 3 — Enforce on the server

The `countFn` must count the **currently active** records for the workspace using the Prisma `dbWorkspaceId` (ObjectId, not SDK UUID).

```typescript
import {
  withPermissionCheck,
  withPlanCheck,
  PLAN_LIMITS,
} from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  // create project logic
}

export const POST = withPermissionCheck(
  withPlanCheck(handlePOST, {
    limit: {
      slug: PLAN_LIMITS.MAX_PROJECTS,
      countFn: dbWorkspaceId =>
        prisma.project.count({
          where: { workspaceId: dbWorkspaceId, isArchived: false },
        }),
    },
  }),
  [WORKSPACE_ROLES.ADMIN]
);
```

Returns **402** with `{ error: "Plan Limit Reached", current, max, upgradeRequired: true }` when limit reached.

### Step 4 — Check on the client (optional but good UX)

```tsx
import { useLimitCheck, PLAN_LIMITS } from "@cms/sass-sdk";

function CreateProjectButton({ currentCount }: { currentCount: number }) {
  const { isAtLimit, limit, remaining } = useLimitCheck(
    PLAN_LIMITS.MAX_PROJECTS
  );

  return (
    <Button
      disabled={isAtLimit(currentCount)}
      title={
        isAtLimit(currentCount) ? `Plan limit: ${limit} projects` : undefined
      }
    >
      New Project
      {!isAtLimit(currentCount) && limit !== null && (
        <span className="text-muted-foreground ml-1 text-xs">
          ({remaining(currentCount)} left)
        </span>
      )}
    </Button>
  );
}
```

`null` limit = unlimited — `isAtLimit()` always returns `false`.

---

## Adding a New QUOTA

A **quota** is metered usage that resets each billing period. Unlike limits, quotas can allow overage billing.

**Example:** Adding `"ai-tokens"` — track AI token usage per billing period.

### Step 1 — Register the constant

File: `packages/sass-sdk/src/plan-slugs.ts`

```typescript
export const PLAN_QUOTAS = {
  STORAGE: "storage",
  AI_TOKENS: "ai-tokens", // ← add here
} as const;
```

### Step 2 — Configure in Buildbase Dashboard

Add `"ai-tokens"` as a metered quota. Set the included amount per plan and whether overage is allowed.

### Step 3 — Register the quota proxy routes (one-time setup)

`withQuotaCheck` (server) calls Buildbase directly via HttpOnly cookie.
`useServerQuotaStatus` / `useServerRecordUsage` (client) call **your app's** proxy routes — these must exist:

```typescript
// apps/user/src/app/api/saas/usage/record/route.ts
import { createRecordUsageHandler } from "@cms/sass-sdk/route-handlers"; // ← subpath, not main barrel
export const POST = createRecordUsageHandler();

// apps/user/src/app/api/saas/usage/status/route.ts
import { createQuotaStatusHandler } from "@cms/sass-sdk/route-handlers";
export const GET = createQuotaStatusHandler();

// apps/user/src/app/api/saas/usage/all/route.ts
import { createAllQuotasHandler } from "@cms/sass-sdk/route-handlers";
export const GET = createAllQuotasHandler();
```

> These are already registered in `apps/user`. Only needed when wiring up a new app (e.g. `apps/admin`).

### Step 4 — Choose recording timing: `'post'` vs `'pre'`

This is the most important decision when wiring a new quota. The wrong choice causes either silent over-billing or silent under-billing.

**Ask: does the resource exist in an external system BEFORE your handler completes?**

| Scenario                                                          | `recordTiming`     | Reason                                                                               |
| ----------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------ |
| API call, message send, AI inference                              | `'post'` (default) | Resource only exists if handler succeeds — charge after 2xx                          |
| File upload (signed URL pattern)                                  | `'pre'`            | File lands in cloud storage before `/complete` is called — charge when URL is issued |
| Any action where "write happened before you know if it succeeded" | `'pre'`            | Pre-charge + auto-revert on failure                                                  |

#### `'post'` — charge after success (default, most common)

```typescript
import {
  withPermissionCheck,
  withPlanCheck,
  withQuotaCheck,
  PLAN_QUOTAS,
  PLAN_FEATURES,
} from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  // run AI inference — only counts if this returns 2xx
}

export const POST = withPermissionCheck(
  withPlanCheck(
    withQuotaCheck(handlePOST, {
      quotaSlug: PLAN_QUOTAS.AI_TOKENS,
      quantity: async req => {
        const body = await req.clone().json();
        return body.estimatedTokens ?? 1000;
      },
      source: "inference",
      allowOverage: false, // block when quota exhausted
      // recordTiming: 'post' is the default — no need to specify
    }),
    { feature: PLAN_FEATURES.AI_ASSISTANT }
  ),
  [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]
);
```

Flow: pre-check quota → run handler → **record after 2xx** (fire-and-forget). If handler fails, nothing is recorded.

#### `'pre'` — charge before action, revert on failure

Use this when the resource is written to an external system (S3, CDN, third-party API) before your handler responds, so a post-charge would arrive too late to prevent the write.

```typescript
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  // generate signed URL — client will write to storage regardless of what happens next
}

export const POST = withPermissionCheck(
  withPlanCheck(
    withQuotaCheck(handlePOST, {
      quotaSlug: PLAN_QUOTAS.MEDIA_STORAGE,
      quantity: async req => {
        const body = await req.clone().json();
        const sizeBytes: number = body.size ?? 0;
        return Math.max(1, Math.ceil(sizeBytes / 1024)); // bytes → KB, min 1
      },
      source: "upload",
      allowOverage: true,
      recordTiming: "pre", // ← charge before handler, auto-revert if handler fails
    }),
    { feature: PLAN_FEATURES.MEDIA_LIBRARY }
  ),
  [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]
);
```

Flow: pre-check quota → **record usage** → run handler → if handler returns non-2xx: **revert with `-quantity`** (fire-and-forget). The revert uses `source: "upload-revert"` automatically.

> **Important:** `req.clone().json()` in the `quantity` function. Always clone — the original request body must remain unconsumed for the handler to read.

> **Known leakage with `'pre'`:** If your handler returns 2xx (quota charged) but a downstream async step later fails (e.g. `/upload/complete` is never called), the charge is not reverted. This is intentional — the external write (file in S3) exists and occupies space. Design for this: if a downstream failure truly means the resource didn't land, add explicit cleanup that calls `recordUsage` with a negative quantity.

Returns **402** with `{ error: "Quota Exhausted", consumed, included, upgradeRequired: true }` when the pre-check blocks.

### Step 5 — Check quota on the client

```tsx
import { useFeatureGate, PLAN_FEATURES, PLAN_QUOTAS } from "@cms/sass-sdk";
import { FeatureButton } from "@/components/feature-gate";

// Combined feature + quota gate — EXHAUSTED → readOnly, NOT_INCLUDED → fallback
<FeatureGate
  featureSlug={PLAN_FEATURES.AI_ASSISTANT}
  quotaSlug={PLAN_QUOTAS.AI_TOKENS}
  fallback={<UpgradeBanner feature="AI Assistant" />}
>
  <AiChatInterface />
</FeatureGate>

// Or as a button
<FeatureButton
  featureSlug={PLAN_FEATURES.AI_ASSISTANT}
  quotaSlug={PLAN_QUOTAS.AI_TOKENS}
  featureName="AI Assistant"
  onExecute={handleGenerate}
>
  Generate
</FeatureButton>
```

### Displaying quota usage to the user

```tsx
import { useServerQuotaStatus } from "@cms/sass-sdk";

function StorageUsageBar({ workspaceId }: { workspaceId: string }) {
  const { data } = useServerQuotaStatus({
    workspaceId,
    quotaSlug: PLAN_QUOTAS.AI_TOKENS,
  });

  if (!data) return null;
  const pct = Math.min((data.consumed / data.included) * 100, 100);

  return (
    <div>
      <div className="bg-muted h-2 rounded-full">
        <div
          className="bg-primary h-2 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-muted-foreground mt-1 text-xs">
        {data.consumed.toLocaleString()} / {data.included.toLocaleString()}{" "}
        tokens
      </p>
    </div>
  );
}
```

---

## Adding Role-Based Access (RBAC)

Roles are defined in `@cms/database/user`. Never use raw strings.

```typescript
import { WORKSPACE_ROLES } from "@cms/database/user";
// WORKSPACE_ROLES.ADMIN   = "admin"
// WORKSPACE_ROLES.EDITOR  = "editor"
// WORKSPACE_ROLES.VIEWER  = "viewer"
```

> **`withPermissionCheck` vs `withRoleCheck`** — two different middlewares for two different role systems:
>
> - `withPermissionCheck` — checks **WORKSPACE_ROLES** (admin/editor/viewer within a workspace). Use this for all user-facing API routes.
> - `withRoleCheck` — checks **APP_ROLES** (system-level admin/user roles). Used for platform-level admin routes (e.g. `apps/admin`). Do not use for workspace resource gates.

### Server — restrict an API route to specific roles

```typescript
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";

// Only admins
export const DELETE = withPermissionCheck(handleDELETE, [
  WORKSPACE_ROLES.ADMIN,
]);

// Admins and editors
export const POST = withPermissionCheck(handlePOST, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
]);

// All authenticated workspace members
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
```

Returns **403** if the user's role is not in the allowed list.

### Client — show/hide UI elements by role

**SDK component — use this for most cases:**

```tsx
import { WhenWorkspaceRoles } from "@cms/sass-sdk";
import { WORKSPACE_ROLES } from "@cms/database/user";

// Show only to admins
<WhenWorkspaceRoles roles={[WORKSPACE_ROLES.ADMIN]}>
  <DeleteButton />
</WhenWorkspaceRoles>

// Show to non-admins (informational)
<WhenWorkspaceRoles roles={[WORKSPACE_ROLES.EDITOR, WORKSPACE_ROLES.VIEWER]} fallback={null}>
  <ReadOnlyNotice />
</WhenWorkspaceRoles>
```

**App hook — for conditional logic in code:**

> Note: `isAdmin`/`isEditor`/`isViewer` live on the **app-level** wrapper at `apps/user/src/hooks/useSDKAuth.ts`.
> The base `@cms/sass-sdk` hook only exposes `userRole` (raw string). Always import from `@/hooks/useSDKAuth`.

```tsx
import { useSDKAuth } from "@/hooks/useSDKAuth";

const { isAdmin, isEditor, isViewer } = useSDKAuth();
const canWrite = isAdmin || isEditor;
```

**Combined role + feature gate:**

```tsx
// FeatureButton accepts hasPermission for combined role + plan check
<FeatureButton
  featureSlug={PLAN_FEATURES.API_ACCESS}
  featureName="API Key Management"
  hasPermission={isAdmin} // role check — NOT_PERMITTED if false
  onExecute={handleCreate}
>
  New Key
</FeatureButton>
```

---

## CSRF Protection

Dashboard API routes (session-based, wrapped in `withPermissionCheck`) are protected by CSRF tokens.
This prevents someone from copying a network request and replaying it from Postman or curl.

**How it works (stateless — no DB table):**

```
Token = HMAC-SHA256(userId + ":" + workspaceId, APP_JWT_SECRET)
```

1. **Login / workspace-change** → server sets `<env>-cms-csrf=<token>` cookie (readable by JS, not HttpOnly)
2. **Every POST/PUT/PATCH/DELETE** → http-client reads cookie, attaches as `x-csrf-token` header
3. **`withPermissionCheck`** → recomputes expected token from JWT claims, compares (constant-time)
4. **Mismatch** → 403. Attacker setting both cookie + header to the same fake value is still blocked — server re-derives from `APP_JWT_SECRET` they don't have.

**Skipped when:** `APP_JWT_SECRET` is not configured (local dev without env), GET/HEAD requests, `Authorization: Bearer <API_SECRET>` (internal API key path).

**Internal team Postman testing:**

Use `Authorization: Bearer <API_SECRET>` — this bypasses CSRF entirely (internal API key path).

```
Authorization: Bearer <API_SECRET value from .env>
```

**Key files:**

- `packages/helpers/src/auth/csrf.ts` — `generateCsrfToken`, `verifyCsrfToken`, `setCsrfCookie`, `clearCsrfCookie`
- `packages/helpers/src/auth/auth-token.ts` — sets CSRF cookie on every `withAuthToken` call (login + workspace-change)
- `packages/helpers/src/auth/with-permission-check.ts` — verifies CSRF on mutating requests
- `packages/http-client/src/base.ts` — reads `<env>-cms-csrf` cookie, attaches `x-csrf-token` header

---

## Middleware Composition Rules

**Critical: order matters.** Plan and quota checks depend on `req.dbWorkspaceId` set by `withPermissionCheck`.

```
withPermissionCheck(          ← outermost — authenticates, sets req.dbWorkspaceId
  withPlanCheck(              ← middle — reads workspace.features / workspace.limits
    withQuotaCheck(           ← inner — calls Buildbase quota API
      handlePOST,             ← innermost — your handler
      { quotaSlug, quantity }
    ),
    { feature, limit }
  ),
  [WORKSPACE_ROLES.ADMIN]
)
```

**Rules:**

1. `withPermissionCheck` is always the **outermost** wrapper.
2. `withPlanCheck` goes inside `withPermissionCheck`.
3. `withQuotaCheck` goes inside `withPlanCheck` (or directly inside `withPermissionCheck` if no plan check needed).
4. You can use `withPlanCheck` with only `feature`, only `limit`, or both.
5. You can stack `withPlanCheck` and `withQuotaCheck` independently — they don't depend on each other.

**Combinations:**

```typescript
// Role only
export const DELETE = withPermissionCheck(handle, [WORKSPACE_ROLES.ADMIN]);

// Role + feature
export const POST = withPermissionCheck(
  withPlanCheck(handle, { feature: PLAN_FEATURES.API_ACCESS }),
  [WORKSPACE_ROLES.ADMIN]
);

// Role + limit
export const POST = withPermissionCheck(
  withPlanCheck(handle, { limit: { slug: PLAN_LIMITS.MAX_PROJECTS, countFn } }),
  [WORKSPACE_ROLES.ADMIN]
);

// Role + feature + limit
export const POST = withPermissionCheck(
  withPlanCheck(handle, {
    feature: PLAN_FEATURES.API_ACCESS,
    limit: { slug: PLAN_LIMITS.MAX_API_KEYS, countFn },
  }),
  [WORKSPACE_ROLES.ADMIN]
);

// Role + limit + quota (full stack)
export const POST = withPermissionCheck(
  withPlanCheck(
    withQuotaCheck(handle, {
      quotaSlug: PLAN_QUOTAS.STORAGE,
      quantity: 1,
      source: "upload",
    }),
    { limit: { slug: PLAN_LIMITS.MAX_ASSETS, countFn } }
  ),
  [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]
);
```

---

## Client UI Patterns

### Pattern 1 — Feature-gated section

```tsx
import { FeatureGate } from "@/components/feature-gate";
import { PLAN_FEATURES } from "@cms/sass-sdk";
import { useSDKAuth } from "@/hooks/useSDKAuth";
import { Button } from "@cms/ui/components/ui/button";

function MyPage() {
  const { openSubscriptionSettings } = useSDKAuth();

  return (
    <FeatureGate
      featureSlug={PLAN_FEATURES.API_ACCESS}
      fallback={
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="font-semibold">API Access not included</p>
          <p className="text-muted-foreground text-sm">
            Upgrade your plan to unlock this feature.
          </p>
          <Button onClick={openSubscriptionSettings}>Upgrade Plan</Button>
        </div>
      }
    >
      <ApiKeysManager />
    </FeatureGate>
  );
}
```

> Always use `openSubscriptionSettings()` (from `useSDKAuth`) in `FeatureGate` fallback "Upgrade Plan" buttons. Do not use `router.push("/settings/billing")` — billing is managed by the Buildbase SDK dialog.

### Pattern 2 — Feature-gated button (most common)

```tsx
import { FeatureButton } from "@/components/feature-gate";
import { PLAN_FEATURES } from "@cms/sass-sdk";

<FeatureButton
  featureSlug={PLAN_FEATURES.API_ACCESS}
  featureName="API Key Management"
  hasPermission={isAdmin}
  onExecute={handleCreate}
>
  <Plus className="mr-2 h-4 w-4" />
  New Key
</FeatureButton>;
```

> `FeatureButton` has **no `upgradePath` prop**. When access is denied, it opens `FeatureAccessDeniedDialog` which calls `openSubscriptionSettings()` (from `useSDKAuth`) to open the Buildbase subscription dialog. Do not pass a route string — billing is handled by the SDK dialog.

> `FeatureButton` internally uses `useAppDialogManager` (`apps/user/src/hooks/useAppDialogManager.ts`) to open `FeatureAccessDeniedDialog`. The dialog is registered in `apps/user/src/dialogs/setup.ts` under `FEATURE_GATE_DIALOG_KEYS.ACCESS_DENIED`.

### Pattern 3 — Role-gated element

```tsx
import { WhenWorkspaceRoles } from "@cms/sass-sdk";
import { WORKSPACE_ROLES } from "@cms/database/user";

<WhenWorkspaceRoles roles={[WORKSPACE_ROLES.ADMIN]}>
  <Button variant="destructive" onClick={handleDelete}>
    Delete
  </Button>
</WhenWorkspaceRoles>;
```

### Pattern 4 — Limit-aware button

```tsx
import { useLimitCheck, PLAN_LIMITS } from "@cms/sass-sdk";

const { isAtLimit, remaining } = useLimitCheck(PLAN_LIMITS.MAX_PROJECTS);

<Button disabled={isAtLimit(projects.length)}>
  New Project{" "}
  {isAtLimit(projects.length)
    ? "(limit reached)"
    : `(${remaining(projects.length)} left)`}
</Button>;
```

### Pattern 5 — Feature + quota gated section (read-only on exhaustion)

```tsx
// When quota is EXHAUSTED: children render with readOnly={true}
// When feature is NOT_INCLUDED: fallback renders
<FeatureGate
  featureSlug={PLAN_FEATURES.AI_ASSISTANT}
  quotaSlug={PLAN_QUOTAS.AI_TOKENS}
  fallback={<UpgradeBanner />}
>
  <AiEditor readOnly={false} />{" "}
  {/* readOnly is injected by FeatureGate when quota exhausted */}
</FeatureGate>
```

### Pattern 6 — Inline role check in code

```tsx
const { isAdmin, isEditor } = useSDKAuth();
const canWrite = isAdmin || isEditor;

<AssetsPage permissions={{ canWrite, canManageTags: isAdmin }} />;
```

---

## Error Response Contracts

All middleware returns structured JSON. Client code should check these codes.

| Middleware            | HTTP Status | `error` field             | When                                        |
| --------------------- | ----------- | ------------------------- | ------------------------------------------- |
| `withPermissionCheck` | 401         | `"Unauthorized"`          | No valid session                            |
| `withPermissionCheck` | 403         | `"Forbidden"`             | Role not in allowed list                    |
| `withPlanCheck`       | 403         | `"Feature Not Available"` | Feature not in plan                         |
| `withPlanCheck`       | 402         | `"Plan Limit Reached"`    | Current count >= max                        |
| `withQuotaCheck`      | 402         | `"Quota Exhausted"`       | Quota available <= 0 and allowOverage=false |

**Feature Not Available (403):**

```json
{
  "error": "Feature Not Available",
  "message": "Your current plan does not include this feature.",
  "feature": "api-access",
  "upgradeRequired": true
}
```

**Plan Limit Reached (402):**

```json
{
  "error": "Plan Limit Reached",
  "message": "You have reached the limit for this resource on your current plan.",
  "limit": "max-api-keys",
  "current": 5,
  "max": 5,
  "upgradeRequired": true
}
```

**Quota Exhausted (402):**

```json
{
  "error": "Quota Exhausted",
  "message": "You have used all included storage for this billing period.",
  "quotaSlug": "storage",
  "consumed": 10737418240,
  "included": 10737418240,
  "upgradeRequired": true
}
```

---

## End-to-End Examples

### Example A — API Key creation (Feature + Limit + Role)

**Constant:**

```typescript
PLAN_FEATURES.API_ACCESS = "api-access";
PLAN_LIMITS.MAX_API_KEYS = "max-api-keys";
```

**Server** (`apps/user/src/app/api/v1/api-keys/route.ts`):

```typescript
export const POST = withPermissionCheck(
  withPlanCheck(handlePOST, {
    feature: PLAN_FEATURES.API_ACCESS,
    limit: {
      slug: PLAN_LIMITS.MAX_API_KEYS,
      countFn: dbWorkspaceId =>
        prisma.apiKey.count({
          where: { workspaceId: dbWorkspaceId, isActive: true },
        }),
    },
  }),
  [WORKSPACE_ROLES.ADMIN]
);
```

**Client button** (`api-keys/page.tsx`):

```tsx
<FeatureButton
  featureSlug={PLAN_FEATURES.API_ACCESS}
  featureName="API Key Management"
  hasPermission={isAdmin}
  onExecute={handleCreate}
>
  New Key
</FeatureButton>
```

**Client role gate** (revoke button):

```tsx
<WhenWorkspaceRoles roles={[WORKSPACE_ROLES.ADMIN]}>
  <Button onClick={() => handleRevoke(key)}>Revoke</Button>
</WhenWorkspaceRoles>
```

---

### Example B — Asset upload (Limit + Quota + Role)

**Constants:**

```typescript
PLAN_LIMITS.MAX_ASSETS = "max-assets";
PLAN_QUOTAS.STORAGE = "storage";
```

**Server** (`upload/complete/route.ts`):

```typescript
export const POST = withPermissionCheck(
  withPlanCheck(
    withQuotaCheck(handlePOST, {
      quotaSlug: PLAN_QUOTAS.STORAGE,
      quantity: 1, // static — body is already consumed by handlePOST; use req.clone() if you need actual file size
      source: "upload",
      allowOverage: true,
    }),
    {
      limit: {
        slug: PLAN_LIMITS.MAX_ASSETS,
        countFn: dbWorkspaceId =>
          AssetsRepository.countByWorkspace(dbWorkspaceId),
      },
    }
  ),
  [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]
);
```

**Client** (`assets/page.tsx`):

```tsx
const { isAdmin, isEditor } = useSDKAuth();
const canWrite = isAdmin || isEditor;

<AssetsPage
  api={API.mediaLibrary}
  workspaceId={workspaceId}
  permissions={{
    canWrite,
    canManageTags: isAdmin,
  }}
/>;
```

---

## Subscription Model — No Free Plan

**This product has no free tier.** New workspaces are blocked from all plan-gated
operations until a paid subscription or trial is active.

### How it works

1. `workspace:created` fires → `workspace.features` and `workspace.limits` are written as `null`.
2. `withPlanCheck` reads `workspace.features` from the local DB. If it is empty/null → `"No Active Subscription"` (HTTP 403). **Fail-closed.**
3. When a user starts a trial or subscribes, Buildbase fires `workspace:updated` with the full plan version. `workspace.features` and `workspace.limits` are populated. All plan-gated operations unblock automatically.

### Trial

Trials (7 or 14 days) are configured in the Buildbase dashboard per plan. They deliver
the same `workspace:updated` event as a paid subscription — no special code handling required.

### Adding a new plan item

When you add a new entry to `PLAN_FEATURES`, `PLAN_LIMITS`, or `PLAN_QUOTAS`:

1. Add the constant to `packages/sass-sdk/src/plan-slugs.ts`.
2. Configure the slug in the Buildbase dashboard on all relevant paid plans.
   - Features: set `true`/`false` per plan tier
   - Limits: set integer cap or `null` (unlimited) per plan tier
   - Quotas: set included amount + overage policy per plan tier
3. There are **no in-code defaults to update** — all plan values come from Buildbase.

> Do NOT add `FREE_TIER_DEFAULTS` or any fallback values. `null` features = no subscription = blocked. This is correct and intentional.

---

## Standards & Hard Rules

1. **Never import `prisma` directly outside of `packages/database`.** All database access from `packages/helpers` and `apps/*` must go through named functions exported from `@cms/database/user` (e.g. `getWorkspacePlan`, `syncWorkspace`, `getWorkspaceMemberRole`). If a query is needed and no function exists yet, add one to `packages/database/src/user/` and export it from the barrel. This keeps DB logic centralized and testable.

2. **Never use string literals for slugs.** Always `PLAN_FEATURES.X`, `PLAN_LIMITS.X`, `PLAN_QUOTAS.X`, `WORKSPACE_ROLES.X`.

3. **One place to define constants.** Add slugs only to `packages/sass-sdk/src/plan-slugs.ts`. Never add them to helpers, apps, or components.

4. **Client imports from `@cms/sass-sdk`.** Never import from `@cms/helpers/auth` in client components — it ships Node.js-only code.

5. **Server imports from `@cms/helpers/auth`.** This re-exports constants from `@cms/sass-sdk` — no need to import from both.

6. **`withPermissionCheck` is always outermost.** It sets `req.dbWorkspaceId` and `req.authenticatedUser`. Without it, plan/quota checks are skipped (internal API key bypass).

7. **Fail-closed everywhere — no subscription = no access.** `withPlanCheck` uses `workspace.subscriptionStatus` (`active` or `trialing` = allowed; anything else = 403). There is no free tier. `useFeatureGate` also checks `subscription.subscriptionStatus` from the Buildbase subscription context — if no active subscription, it returns `NOT_INCLUDED` (fail-closed). The server and client now agree: no subscription = blocked. Use `SubscriptionStatusBanner` (`apps/user/src/components/subscription/SubscriptionStatusBanner.tsx`) to surface the upgrade prompt passively in the layout.

8. **`null` limit = unlimited.** When `workspace.limits["max-api-keys"]` is `null`, `withPlanCheck` and `useLimitCheck` both treat it as no ceiling.

9. **Quotas are fire-and-forget.** `withQuotaCheck` records usage after a 2xx response asynchronously. A recording failure does not fail the request.

10. **Do not gate read operations.** `GET` handlers that list resources typically only need `withPermissionCheck`. Feature/limit/quota gates are for write/create/mutate operations.

11. **Match the Buildbase dashboard slug exactly.** The string in `PLAN_FEATURES`, `PLAN_LIMITS`, and `PLAN_QUOTAS` must be identical to the slug configured in the Buildbase dashboard. A mismatch causes silent fail-open.

12. **Use `WhenWorkspaceRoles` (from `@cms/sass-sdk`) for role-based UI.** Do not recreate role-checking logic. `RoleGate` was deleted — it was a zero-value wrapper.

13. **Combine role check with feature check using `hasPermission`.** Pass `hasPermission={isAdmin}` to `FeatureButton` / `useFeatureGate` rather than nesting `WhenWorkspaceRoles` inside a `FeatureGate`.

14. **`SubscriptionContextProvider` and `QuotaUsageContextProvider` are provided by `SaaSOSProvider`** — mounted via `SaaSProvider` inside `AppProviders`. You do not mount them separately. Any component using `useFeatureGate`, `useLimitCheck`, or `useSubscriptionContext` must be rendered inside `AppProviders`.

15. **`route-handlers` is a server-only subpath import.** Import as `"@cms/sass-sdk/route-handlers"` — it is intentionally NOT re-exported from `"@cms/sass-sdk"` to prevent server-only code from entering client bundles.

16. **Server and client feature-check logic differ slightly.** Server (`withPlanCheck`) blocks when `features[slug] !== true` — anything not explicitly `true` is denied once plan data is synced. Client (`useFeatureGate`) blocks only when `features[slug] === false` explicitly. In practice this doesn't matter — Buildbase always sets features as `true` or `false` in the plan version. Do not rely on the difference.

17. **`apps/admin` uses `APP_ROLES` + `withAuth`, not `WORKSPACE_ROLES` + `withPermissionCheck`.** Admin is a system-level app (platform operators), not a workspace-level app. Feature/limit/quota enforcement does not apply to admin routes. Pass `showProfile={false}` to `DashboardConfigProvider` in the admin layout — the admin app has no workspace profile page.

18. **No profile page — profile is managed by the Buildbase SDK.** There is no `/profile` route in any app. The "Profile" item in the sidebar user menu calls `openWorkspaceSettings('profile')` from `useSDKAuth()`. Similarly, all "Upgrade Plan" buttons call `openSubscriptionSettings()` (which wraps `openWorkspaceSettings('subscription')`). Never route to an internal billing or profile path. `WorkspaceSettingsSection` values: `'profile' | 'general' | 'users' | 'subscription' | 'usage' | 'features' | 'danger'`.

19. **`apps/public` has no `SaaSProvider` intentionally.** It is a public-facing content site with no authenticated users. Do not add subscription context to it unless you are building authenticated features.

20. **`apps/video` is a Remotion renderer, not a Next.js web app.** It has no API routes, no auth, and no feature gates. Not subject to RBAC rules.

---

## App-by-App Coverage

| App           | Auth middleware       | Role system       | Plan checks         | Quota checks | SaaSProvider   | Profile / Billing            | Notes                                            |
| ------------- | --------------------- | ----------------- | ------------------- | ------------ | -------------- | ---------------------------- | ------------------------------------------------ |
| `apps/user`   | `withPermissionCheck` | `WORKSPACE_ROLES` | ✅ API keys, assets | ✅ Storage   | ✅             | `openWorkspaceSettings(...)` | Full feature gate system; no /profile route      |
| `apps/admin`  | `withAuth`            | `APP_ROLES`       | N/A                 | N/A          | ✅             | `showProfile={false}`        | System-level app; profile menu hidden in sidebar |
| `apps/public` | None                  | None              | N/A                 | N/A          | ❌ intentional | N/A                          | Public content delivery; no auth needed          |
| `apps/video`  | None                  | None              | N/A                 | N/A          | N/A            | N/A                          | Remotion renderer — not a web app                |
