# Plan Design — Feature / Limit / Quota Reference

This document is the product-level design spec for the plan enforcement system.
It covers what every plan item controls, how enforcement works end-to-end (server
and client), and the exact developer checklist for adding new plan items.

---

## Subscription Model

**There is no free plan.** New workspaces start blocked. Access is granted when a
**paid subscription** or **trial** (7 or 14 days) is activated.

```
workspace:created       → workspace.features = null, workspace.limits = null
                        → all plan-gated API routes return 403 "No Active Subscription"

trial / subscription    → Buildbase fires workspace:updated with full plan data
                        → workspace.features and workspace.limits are populated in local DB
                        → all plan-gated routes unblock automatically

subscription cancelled  → Buildbase fires workspace:updated with empty plan
                        → workspace.features = {}, workspace.limits = {}
                        → routes re-block (fail-closed again)
```

Trials are configured in the Buildbase dashboard per plan. They produce the same
`workspace:updated` event as a paid subscription — no special code handling required.

---

## Current Plan Items

### API Module

Controls workspace access to API keys and programmatic API calls.

| Constant                   | Slug           | Type    | Controls                                | Enforcement                  |
| -------------------------- | -------------- | ------- | --------------------------------------- | ---------------------------- |
| `PLAN_FEATURES.API_ACCESS` | `api-access`   | Feature | Is the API module enabled on this plan? | `withPlanCheck({ feature })` |
| `PLAN_LIMITS.MAX_API_KEYS` | `max-api-keys` | Limit   | Max active API keys per workspace       | `withPlanCheck({ limit })`   |
| `PLAN_QUOTAS.API_CALLS`    | `api-calls`    | Quota   | API calls per billing period (metered)  | `withQuotaCheck`             |

**Typical plan values (configure in Buildbase dashboard):**

| Plan       | api-access | max-api-keys | api-calls (included) | api-calls (overage) |
| ---------- | ---------- | ------------ | -------------------- | ------------------- |
| Starter    | true       | 3            | 5,000 / month        | blocked             |
| Pro        | true       | 10           | 50,000 / month       | $5 per 1,000 extra  |
| Enterprise | true       | null (∞)     | unlimited            | n/a                 |

---

### Media Library Module

Controls workspace access to file storage and asset management.

| Constant                      | Slug            | Type    | Controls                                   | Enforcement                  |
| ----------------------------- | --------------- | ------- | ------------------------------------------ | ---------------------------- |
| `PLAN_FEATURES.MEDIA_LIBRARY` | `media-library` | Feature | Is the media library enabled on this plan? | `withPlanCheck({ feature })` |
| `PLAN_QUOTAS.MEDIA_STORAGE`   | `media-storage` | Quota   | Storage consumed (KB) per billing period   | `withQuotaCheck`             |

**Typical plan values (configure in Buildbase dashboard):**

> Quota units are **KB**. Convert plan limits accordingly (500 MB = 512,000 KB, 10 GB = 10,240,000 KB).

| Plan       | media-library | media-storage (included) | media-storage (overage)  |
| ---------- | ------------- | ------------------------ | ------------------------ |
| Starter    | true          | 512,000 KB (500 MB)      | blocked                  |
| Pro        | true          | 10,240,000 KB (10 GB)    | $0.10 per extra 1,024 KB |
| Enterprise | true          | unlimited                | n/a                      |

**Why no hard limit for storage count?**
Storage is better modelled as a metered quota (KB used) than a count of files.
The quota handles both blocking (free/starter) and overage billing (pro) in one
mechanism. Hard limits (`PLAN_LIMITS`) fit discrete countable resources like keys, seats, or projects.

---

## Usage Recording Timing — Pre-charge vs Post-charge

Not all quotas should be recorded at the same point in the request lifecycle.
The correct timing depends on whether the resource is created **before or after** the API handler runs.

| Timing          | `recordTiming`     | Record when         | Revert on failure                               | Use for                                                         |
| --------------- | ------------------ | ------------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| **Pre-charge**  | `'pre'`            | Before handler runs | ✅ Auto-reverted by `withQuotaCheck` on non-2xx | Storage uploads — file lands in S3 before `/complete` is called |
| **Post-charge** | `'post'` (default) | After 2xx response  | N/A — not recorded if handler fails             | Discrete actions — API calls, message sends, AI inferences      |

### Storage (`MEDIA_STORAGE`) — Pre-charge at signed URL

```
Client                  /api/assets/upload          /api/assets/upload/complete
  │                            │                               │
  │── POST (filename, size) ──►│                               │
  │                            │ withQuotaCheck pre-charge     │
  │                            │ recordTiming: 'pre'           │
  │                            │ quantity: ceil(size / 1KB)    │
  │                            │ ► recordUsage(+KB) ───────────┤ (quota reserved)
  │◄── 200 { url, path } ──────│                               │
  │                            │                               │
  │── PUT file to S3 ──────────────────────────────────────────┤ (file in storage)
  │                            │                               │
  │── POST (path, size) ───────────────────────────────────────►│
  │                            │                               │ success → quota stays
  │◄── 200 { asset } ──────────────────────────────────────────│
  │                            │                               │
  │                       IF /complete fails:                   │
  │                            │ withQuotaCheck auto-reverts   │
  │                            │ ► recordUsage(-KB) ───────────┤ (quota restored)
```

**Why not post-charge at /complete?**
By the time `/complete` is called, the file already exists in cloud storage. A post-charge pre-check at that point is too late to prevent the upload — it can only fail the metadata write while the binary is already stored. Pre-charging at the signed URL step is the correct prevention point.

**Known leakage:** If a user gets a signed URL but never calls `/complete` (browser crash, abandoned upload), the pre-charged quota remains until the next billing period reset. This is acceptable — the URL expires in 1 hour and the binary may still exist in storage. This matches the reference implementation behavior.

### API Calls (`API_CALLS`) — Post-charge via `withApiKeyAuth`

API key routes authenticate differently from session routes — they have no `saas_session` cookie.
`withApiKeyAuth` handles quota tracking using a **server-side cached session** (`getServerSession`),
so there is no per-request token exchange overhead.

```
Client                  /api/v1/[resource]
  │                            │
  │── API call (Bearer key) ──►│
  │                            │ withApiKeyAuth
  │                            │  1. verify key + scope
  │                            │  2. per-key rate limit (Redis)
  │                            │  3. quota pre-check (getQuotaStatus)
  │                            │     → 402 if exhausted + allowOverage=false
  │                            │  4. execute handler
  │◄── 200 response ───────────│
  │                            │  5. recordUsage(+1) fire-and-forget
```

API calls are discrete — post-charging is correct: only bill for calls that returned a response.

Usage pattern in a v1 route:

```typescript
import { withApiKeyAuth } from "@cms/api-helpers/middleware/with-api-key-auth";
import { PLAN_QUOTAS } from "@cms/sass-sdk";

export const GET = withApiKeyAuth(
  async (req, ctx) => {
    // ctx.workspaceId, ctx.scopes, ctx.apiKeyId
    return NextResponse.json({ data: [...] });
  },
  "resource:read",
  { quotaSlug: PLAN_QUOTAS.API_CALLS, quantity: 1, source: "api-v1", allowOverage: false }
);
```

**Session caching:** `getServerSession()` is cached in module memory (resets on cold start).
The session is org-level, valid for 30 days, and backed by `SAAS_API_TOKEN_SECRET`.

---

## Data Flow — Where Each Hook Gets Its Data

| Hook / Middleware               | Data source                                          | Fail behaviour (no subscription)                                                  |
| ------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| `withPlanCheck` (server)        | Local MongoDB `workspace.features/limits`            | **Blocked — 403** ✅ fail-closed                                                  |
| `withQuotaCheck` (server)       | Buildbase quota API (server-to-server)               | Allowed (no quota data = no block) — but `withPlanCheck` already blocked above it |
| `useFeatureGate` (client)       | `subscription.subscriptionStatus` via SaaSOSProvider | **Blocked — NOT_INCLUDED** ✅ fail-closed                                         |
| `useLimitCheck` (client)        | Buildbase `planVersion` via SaaSOSProvider           | **Fail-open** ⚠️ (shows as unlimited — server enforces)                           |
| `useServerQuotaStatus` (client) | Buildbase quota API via your proxy route             | Returns null — no usage shown                                                     |

**`useFeatureGate` is fail-closed** — it checks `subscription.subscriptionStatus`
(`active` or `trialing`) before checking the feature flag. No active subscription →
`NOT_INCLUDED` state → `FeatureGate` renders fallback, `FeatureButton` shows Crown
indicator. The client and server now agree.

**`useLimitCheck` is still fail-open** (reads from `planVersion` which may be non-null
even without a subscription on some Buildbase default plans). The server blocks create
operations regardless — this is only a UX concern.

**Upgrade prompt:** Use `openSubscriptionSettings()` from `useSDKAuth()` in all
"Upgrade Plan" buttons. Do not route to an internal billing page:

```tsx
const { openSubscriptionSettings } = useSDKAuth();

<Button onClick={openSubscriptionSettings}>Upgrade Plan</Button>;
```

The `SubscriptionStatusBanner` component (`apps/user/src/components/subscription/SubscriptionStatusBanner.tsx`)
is already mounted in the user app dashboard layout and surfaces a passive upgrade
prompt when the subscription is inactive.

---

## Developer Checklist — Adding a New Plan Item

### New FEATURE flag

```
1. packages/sass-sdk/src/plan-slugs.ts
   → Add PLAN_FEATURES.YOUR_FEATURE = "your-feature-slug"

2. Buildbase dashboard → Plans → Features tab
   → Add "your-feature-slug" to each paid plan (true/false per tier)

3. API route (POST/PUT/DELETE handler)
   → withPlanCheck(handler, { feature: PLAN_FEATURES.YOUR_FEATURE })
   → wrapped inside withPermissionCheck

4. Navigation
   → <FeatureGate featureSlug={PLAN_FEATURES.YOUR_FEATURE} fallback={null}>
       <NavItem href="/your-feature" />
     </FeatureGate>

5. Page / section — fallback uses openSubscriptionSettings, NOT router.push
   → const { openSubscriptionSettings } = useSDKAuth();
   → <FeatureGate
       featureSlug={PLAN_FEATURES.YOUR_FEATURE}
       fallback={
         <div>
           <p>Upgrade to access this feature.</p>
           <Button onClick={openSubscriptionSettings}>Upgrade Plan</Button>
         </div>
       }
     >
       <YourFeatureContent />
     </FeatureGate>

6. Primary action button (upgrade is handled automatically inside FeatureButton)
   → <FeatureButton featureSlug={PLAN_FEATURES.YOUR_FEATURE} featureName="..." onExecute={fn}>
       Create
     </FeatureButton>
     (no upgradePath prop — FeatureButton calls openSubscriptionSettings() internally)
```

---

### New LIMIT

```
1. packages/sass-sdk/src/plan-slugs.ts
   → Add PLAN_LIMITS.MAX_YOUR_THING = "max-your-thing"

2. Buildbase dashboard → Plans → Limits tab
   → Add "max-your-thing" per plan (integer or null for unlimited)

3. API route (create/POST handler)
   → withPlanCheck(handler, {
       limit: {
         slug: PLAN_LIMITS.MAX_YOUR_THING,
         countFn: dbWorkspaceId =>
           prisma.yourModel.count({ where: { workspaceId: dbWorkspaceId } }),
       },
     })

4. List / settings page — show remaining count
   → const { isAtLimit, remaining, limit } = useLimitCheck(PLAN_LIMITS.MAX_YOUR_THING)
   → disable create button when isAtLimit(currentCount)
   → show "{currentCount} / {limit ?? '∞'} used"
```

---

### New QUOTA

```
1. packages/sass-sdk/src/plan-slugs.ts
   → Add PLAN_QUOTAS.YOUR_QUOTA = "your-quota"

2. Buildbase dashboard → Plans → Quotas tab
   → Add "your-quota" per plan:
     - Starter: X included, overage: false (block)
     - Pro: Y included, overage: true, price: $X per N units

3. API route (action handler) — choose timing:
   → Post-charge (default, for discrete actions like API calls):
     withQuotaCheck(handler, {
       quotaSlug: PLAN_QUOTAS.YOUR_QUOTA,
       quantity: 1,
       source: "your-action",
       allowOverage: true,
       // recordTiming: 'post' is the default — records after 2xx
     })

   → Pre-charge (for uploads / storage where resource exists before handler completes):
     withQuotaCheck(handler, {
       quotaSlug: PLAN_QUOTAS.YOUR_QUOTA,
       quantity: async req => computeFromRequest(req),
       source: "your-action",
       allowOverage: true,
       recordTiming: 'pre', // records before handler, auto-reverts on non-2xx
     })
   → DO NOT call record() manually — withQuotaCheck handles recording and revert

4. Settings / billing page — show usage bar
   → const { data } = useServerQuotaStatus({ workspaceId, quotaSlug: PLAN_QUOTAS.YOUR_QUOTA })
   → render consumed / included with progress bar

5. Action button — shows EXHAUSTED state
   → <FeatureButton quotaSlug={PLAN_QUOTAS.YOUR_QUOTA} featureName="..." onExecute={fn}>
       Do Action
     </FeatureButton>
```

---

## PR Checklist (copy into your PR description)

```
## Plan Enforcement Checklist

### Constants
- [ ] Slug added to PLAN_FEATURES / PLAN_LIMITS / PLAN_QUOTAS in plan-slugs.ts
- [ ] NO in-code defaults added (all plan values come from Buildbase dashboard)

### Buildbase Dashboard
- [ ] Slug configured on all paid plan tiers
- [ ] Overage policy set (quotas only)

### Server — API Routes
- [ ] withPlanCheck({ feature }) on relevant POST/PUT/DELETE
- [ ] withPlanCheck({ limit: { slug, countFn } }) on create route
- [ ] withQuotaCheck({ quotaSlug, quantity, source, allowOverage }) on action route
- [ ] withPermissionCheck is always outermost

### Client — UI
- [ ] FeatureGate hides nav item and page section when feature not included
- [ ] FeatureButton used for primary create / action button
- [ ] useLimitCheck shows remaining count + disables button at cap
- [ ] useServerQuotaStatus renders usage bar on settings/billing page

### Testing
- [ ] No subscription: all plan-gated API routes return 403
- [ ] Active subscription: feature gate passes, correct limits enforced
- [ ] Limit at cap: returns 402 "Plan Limit Reached"
- [ ] Quota exhausted + allowOverage=false: returns 402 "Quota Exhausted"
- [ ] Quota exhausted + allowOverage=true: request succeeds, usage recorded
```

---

## Full Slug Reference

```typescript
// packages/sass-sdk/src/plan-slugs.ts

PLAN_FEATURES = {
  API_ACCESS: "api-access", // API module on/off
  MEDIA_LIBRARY: "media-library", // Media library on/off
};

PLAN_LIMITS = {
  MAX_API_KEYS: "max-api-keys", // Hard cap on API key count (null = unlimited)
};

PLAN_QUOTAS = {
  API_CALLS: "api-calls", // Monthly API call budget (metered)
  MEDIA_STORAGE: "media-storage", // Storage in KB per billing period (metered)
};
```

---

## Upgrade / Billing Dialog

All "Upgrade Plan" CTAs open the Buildbase subscription dialog via the SDK. There is no internal billing page.

```typescript
// packages/sass-sdk/src/hooks/useSDKAuth.ts exposes:
const { openWorkspaceSettings, openSubscriptionSettings } = useSDKAuth();

openSubscriptionSettings(); // → opens 'subscription' section
openWorkspaceSettings("profile"); // → opens 'profile' section
// WorkspaceSettingsSection: 'profile' | 'general' | 'users' | 'subscription' | 'usage' | 'features' | 'danger'
```

- `FeatureButton` calls `openSubscriptionSettings()` automatically on denial — no prop needed.
- `FeatureGate` fallback buttons must call `openSubscriptionSettings()` explicitly.
- `NavUser` (sidebar) calls `openWorkspaceSettings('profile')` on Profile click — no `/profile` route exists.
