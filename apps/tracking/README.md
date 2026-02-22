# Tracking App

The tracking app handles short link redirects, click tracking, and domain resolution. It runs middleware in Edge Runtime for optimal performance.

## Architecture

### Edge Runtime Compatibility

This app uses **Next.js middleware** which runs in **Edge Runtime**. Edge Runtime has limitations:

- Cannot use Node.js APIs (like `fs`, `crypto.randomBytes`)
- Cannot bundle Prisma Client (requires Node.js and WASM modules)
- Limited to Web APIs and fetch

### Solution: Internal API Routes

To work around Edge Runtime limitations, we use **internal API routes** that run in **Node.js runtime**:

```
Middleware (Edge Runtime)
  ↓ (fetch)
edge-db.ts (Edge-compatible functions)
  ↓ (fetch)
Internal API Routes (Node.js Runtime)
  ↓
Prisma Client
  ↓
Database
```

### File Structure

#### Middleware Files (Edge Runtime)

- `src/middleware.ts` - Main middleware handler
- `src/lib/resolve-link.ts` - Link resolution logic
- `src/lib/resolve-well-known.ts` - `.well-known` path resolution
- `src/lib/record-click.ts` - Click event recording
- `src/lib/edge-db.ts` - Edge-compatible database access functions

#### Internal API Routes (Node.js Runtime)

- `src/app/api/internal/get-link/route.ts` - Fetch link by domain and key
- `src/app/api/internal/get-domain/route.ts` - Fetch domain by slug
- `src/app/api/internal/record-click/route.ts` - Record click events

#### Regular API Routes (Node.js Runtime)

- `src/app/api/verify-password/route.ts` - Password verification (uses Prisma directly)
- `src/app/api/health/route.ts` - Health check endpoint

## How It Works

### 1. Link Resolution Flow

When a request comes in:

1. **Middleware** (Edge Runtime) intercepts the request
2. Checks cache for link data
3. If not cached, calls `getLinkByDomainKeyEdge()` from `edge-db.ts`
4. `edge-db.ts` makes a `fetch()` call to `/api/internal/get-link`
5. Internal API route (Node.js Runtime) uses Prisma to query database
6. Response is returned to middleware
7. Middleware redirects or serves content

### 2. Click Tracking Flow

When a click needs to be recorded:

1. **Middleware** calls `recordClickEvent()` from `record-click.ts`
2. `recordClickEvent()` calls `recordClickEdge()` from `edge-db.ts`
3. `edge-db.ts` makes a `fetch()` call to `/api/internal/record-click`
4. Internal API route (Node.js Runtime) uses Prisma to save click event
5. Returns success (fire-and-forget)

### 3. Domain Resolution Flow

For `.well-known` paths:

1. **Middleware** calls `resolveWellKnown()`
2. Checks cache for domain data
3. If not cached, calls `getDomainBySlugEdge()` from `edge-db.ts`
4. `edge-db.ts` makes a `fetch()` call to `/api/internal/get-domain`
5. Internal API route (Node.js Runtime) uses Prisma to query database
6. Returns domain configuration

## Edge-Compatible Functions

All database access from middleware goes through `edge-db.ts`:

- `getLinkByDomainKeyEdge(request, domain, key)` - Get link data
- `getDomainBySlugEdge(request, slug)` - Get domain data
- `recordClickEdge(request, clickData)` - Record click event

These functions use `fetch()` to call internal API routes, avoiding Prisma bundling in Edge Runtime.

## Environment Variables

Required environment variables:

```bash
# Internal API secret for securing internal API routes
INTERNAL_API_SECRET=your-secret-key-here

# Database connection (used by API routes in Node.js runtime)
DATABASE_URL=your-database-url

# Cache configuration (used by middleware)
UPSTASH_REDIS_REST_URL=your-redis-url
UPSTASH_REDIS_REST_TOKEN=your-redis-token

# App URLs (for webhook dispatching)
NEXT_PUBLIC_APP_URL=https://your-app-url.com
USER_APP_URL=https://your-user-app-url.com
```

## Important Notes

### ✅ Safe for Edge Runtime

- `@cms/database/constants` - Constants only, no Prisma
- `edge-db.ts` functions - Use fetch, no Prisma
- Cache operations - Use `@cms/cache/factory`
- Web APIs - `fetch()`, `URL`, `Headers`, etc.

### ❌ NOT Safe for Edge Runtime

- Direct Prisma imports - `import { prisma } from "@cms/database"`
- `@cms/database/functions` - Contains Prisma imports
- Node.js APIs - `fs`, `crypto.randomBytes`, etc.

### API Routes vs Middleware

- **API Routes** (`/api/*`) run in **Node.js runtime** by default
  - Can use Prisma directly
  - Can use all Node.js APIs
  - Example: `/api/verify-password` uses Prisma directly

- **Middleware** (`middleware.ts`) runs in **Edge Runtime**
  - Must use internal API routes for database access
  - Limited to Web APIs
  - Example: Link resolution uses `edge-db.ts` → internal API routes

## Development

### Running the App

```bash
# From monorepo root
yarn dev

# Or specifically for tracking app
cd apps/tracking
yarn dev
```

### Building

```bash
# From monorepo root
yarn build

# The build will fail if Prisma is imported in middleware code
# Make sure all database access goes through edge-db.ts
```

### Testing Edge Runtime Compatibility

To verify no Prisma is bundled for Edge Runtime:

1. Run `yarn build`
2. Check for errors like:
   - `Module not found: Can't resolve './query_engine_bg.js'`
   - `A Node.js module is loaded ('crypto' at line X) which is not supported in the Edge Runtime`

If you see these errors, check:

- Are you importing from `@cms/database` in middleware or files called from middleware?
- Are you using `edge-db.ts` functions for all database access?
- Are internal API routes properly set up?

## Troubleshooting

### Build Fails with Prisma Errors

**Problem:** Build fails with Prisma WASM module errors in Edge Middleware.

**Solution:**

1. Check that middleware code doesn't import Prisma directly
2. Ensure all database access uses `edge-db.ts` functions
3. Verify internal API routes are set up correctly
4. Check that `INTERNAL_API_SECRET` is set in environment

### Internal API Routes Return 401

**Problem:** Internal API routes return "Unauthorized".

**Solution:**

1. Set `INTERNAL_API_SECRET` environment variable
2. Ensure `edge-db.ts` uses the same secret when calling API routes
3. Check that the secret matches in both places

### Click Events Not Recording

**Problem:** Click events are not being saved to database.

**Solution:**

1. Check that `/api/internal/record-click` route exists and works
2. Verify `recordClickEvent()` is calling `recordClickEdge()` from `edge-db.ts`
3. Check database connection in Node.js runtime (API routes)
4. Verify `INTERNAL_API_SECRET` is set correctly

## References

- [Next.js Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [Edge Runtime](https://nextjs.org/docs/app/api-reference/edge)
- [Prisma Edge Compatibility](https://www.prisma.io/docs/guides/deployment/edge-deployment)
