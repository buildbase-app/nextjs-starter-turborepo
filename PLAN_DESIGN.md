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
| `PLAN_QUOTAS.MEDIA_STORAGE`   | `media-storage` | Quota   | Storage consumed (MB) per billing period   | `withQuotaCheck`             |

**Typical plan values (configure in Buildbase dashboard):**

| Plan       | media-library | media-storage (included) | media-storage (overage) |
| ---------- | ------------- | ------------------------ | ----------------------- |
| Starter    | true          | 500 MB / month           | blocked                 |
| Pro        | true          | 10,000 MB / month        | $0.10 per extra GB      |
| Enterprise | true          | unlimited                | n/a                     |

**Why no hard limit for storage count?**
Storage is better modelled as a metered quota (MB used) than a count of files.
The quota handles both blocking (free/starter) and overage billing (pro) in one
mechanism. Hard limits (`PLAN_LIMITS`) fit discrete countable resources like keys, seats, or projects.

---

## Data Flow — Where Each Hook Gets Its Data

| Hook / Middleware               | Data source                                | Fail behaviour (no subscription)                                                  |
| ------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------- |
| `withPlanCheck` (server)        | Local MongoDB `workspace.features/limits`  | **Blocked — 403** ✅ fail-closed                                                  |
| `withQuotaCheck` (server)       | Buildbase quota API (server-to-server)     | Allowed (no quota data = no block) — but `withPlanCheck` already blocked above it |
| `useFeatureGate` (client)       | Buildbase `planVersion` via SaaSOSProvider | **Fail-open** ⚠️ (shows as allowed — server enforces)                             |
| `useLimitCheck` (client)        | Buildbase `planVersion` via SaaSOSProvider | **Fail-open** ⚠️ same as above                                                    |
| `useServerQuotaStatus` (client) | Buildbase quota API via your proxy route   | Returns null — no usage shown                                                     |

**Client-side is fail-open when no subscription** because client hooks read from
Buildbase's `planVersion`, which is `null` with no subscription. This does NOT
create a security hole — the server blocks all writes. It IS a UX gap:
buttons appear enabled but actions fail with 403.

**Fix:** Add a subscription wall in your app layout:

```tsx
// apps/user/src/app/(dashboard)/layout.tsx
const { response } = useSubscriptionContext();
if (!response?.planVersion) {
  redirect("/billing"); // or show a subscribe banner
}
```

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

5. Page / section
   → <FeatureGate featureSlug={PLAN_FEATURES.YOUR_FEATURE} fallback={<UpgradeBanner />}>
       <YourFeatureContent />
     </FeatureGate>

6. Primary action button
   → <FeatureButton featureSlug={PLAN_FEATURES.YOUR_FEATURE} featureName="..." onExecute={fn}>
       Create
     </FeatureButton>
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

3. API route (action handler)
   → withQuotaCheck(handler, {
       quotaSlug: PLAN_QUOTAS.YOUR_QUOTA,
       quantity: 1,         // or (req) => computeFromRequest(req)
       source: "your-action",
       allowOverage: true,  // true = bill overage; false = hard block
     })
   → DO NOT call record() manually — withQuotaCheck records on 2xx automatically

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
  MEDIA_STORAGE: "media-storage", // Storage in MB per billing period (metered)
};
```
