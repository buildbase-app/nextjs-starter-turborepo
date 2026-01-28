# Testing Plan: `@cms/testing`

> **Status:** Planning  
> **Last Updated:** 2026-01-28  
> **Owner:** Dharmendra

---

## Overview

Enterprise-grade testing infrastructure for the CMS Monorepo. This package provides shared testing utilities, configurations, and patterns for both API and UI testing across all apps and packages.

---

## Package Structure

```
packages/testing/
├── src/
│   ├── index.ts                    # Main exports
│   │
│   ├── config/                     # Test configurations
│   │   ├── vitest.config.ts        # Shared Vitest config
│   │   ├── vitest.workspace.ts     # Workspace config for monorepo
│   │   ├── playwright.config.ts    # Shared Playwright config
│   │   └── jest.config.ts          # Jest config (if needed)
│   │
│   ├── setup/                      # Test setup files
│   │   ├── unit.setup.ts           # Unit test setup
│   │   ├── integration.setup.ts    # Integration test setup
│   │   ├── e2e.setup.ts            # E2E test setup
│   │   └── global.setup.ts         # Global setup (DB, env)
│   │
│   ├── mocks/                      # Shared mocks
│   │   ├── prisma.mock.ts          # Prisma client mock
│   │   ├── redis.mock.ts           # Redis/cache mock
│   │   ├── qstash.mock.ts          # QStash mock
│   │   ├── http.mock.ts            # HTTP/fetch mock (MSW)
│   │   ├── next.mock.ts            # Next.js mocks (router, headers, cookies)
│   │   ├── buildbase.mock.ts       # Buildbase SDK mock
│   │   └── storage.mock.ts         # File storage mock
│   │
│   ├── fixtures/                   # Test data factories
│   │   ├── user.fixture.ts         # User factory
│   │   ├── workspace.fixture.ts    # Workspace factory
│   │   ├── index.ts                # Factory exports & helpers
│   │   └── README.md               # Fixture usage guide
│   │
│   ├── utils/                      # Test utilities
│   │   ├── render.tsx              # Custom render with providers
│   │   ├── api-test.ts             # API route testing helpers
│   │   ├── db-test.ts              # Database testing helpers
│   │   ├── wait.ts                 # Async wait utilities
│   │   ├── assertions.ts           # Custom assertions
│   │   └── coverage.ts             # Coverage utilities
│   │
│   ├── e2e/                        # E2E utilities
│   │   ├── fixtures/               # Playwright fixtures
│   │   │   ├── auth.fixture.ts     # Auth state fixture
│   │   │   ├── db.fixture.ts       # DB seeding fixture
│   │   │   └── base.fixture.ts     # Extended test fixture
│   │   ├── pages/                  # Page Object Models
│   │   │   ├── base.page.ts        # Base page class
│   │   │   ├── login.page.ts       # Login page POM
│   │   │   ├── dashboard.page.ts   # Dashboard page POM
│   │   │   └── index.ts            # POM exports
│   │   └── helpers/                # E2E helpers
│   │       ├── navigation.ts       # Navigation helpers
│   │       └── visual.ts           # Visual regression helpers
│   │
│   └── scripts/                    # Test scripts
│       ├── seed.ts                 # Database seeding
│       ├── reset-db.ts             # Database reset
│       └── generate-coverage.ts    # Coverage report generation
│
├── package.json
├── tsconfig.json
└── README.md
```

---

## Testing Pyramid Strategy

```
                    ┌─────────────┐
                    │    E2E      │  ~10% - Critical user journeys
                    │  (Playwright)│
                    └──────┬──────┘
                           │
                   ┌───────┴───────┐
                   │  Integration  │  ~20% - API routes, DB operations
                   │   (Vitest)    │
                   └───────┬───────┘
                           │
            ┌──────────────┴──────────────┐
            │         Unit Tests          │  ~70% - Components, utils, hooks
            │          (Vitest)           │
            └─────────────────────────────┘
```

---

## 1. Unit Testing

### 1.1 Configuration

**Tools:** Vitest + React Testing Library + happy-dom

```ts
// packages/testing/src/config/vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['@cms/testing/setup/unit.setup'],
    include: ['**/*.{test,spec}.{ts,tsx}'],
    exclude: ['**/e2e/**', '**/node_modules/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mocks/**',
        '**/fixtures/**',
      ],
      thresholds: {
        statements: 80,
        branches: 75,
        functions: 80,
        lines: 80,
      },
    },
    testTimeout: 10000,
    hookTimeout: 10000,
  },
});
```

### 1.2 Component Testing

```tsx
// Example: Testing a UI component
import { render, screen, userEvent } from '@cms/testing';
import { Button } from '@cms/ui/button';

describe('Button', () => {
  it('renders with correct text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click me</Button>);
    
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Click me</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
```

### 1.3 Hook Testing

```tsx
// Example: Testing a custom hook
import { renderHook, act } from '@cms/testing';
import { useToggle } from '@cms/hooks-manager/hooks/use-toggle';

describe('useToggle', () => {
  it('initializes with default value', () => {
    const { result } = renderHook(() => useToggle(false));
    expect(result.current[0]).toBe(false);
  });

  it('toggles value', () => {
    const { result } = renderHook(() => useToggle(false));
    
    act(() => {
      result.current[1].toggle();
    });
    
    expect(result.current[0]).toBe(true);
  });
});
```

### 1.4 Utility Testing

```ts
// Example: Testing pure utility functions
import { formatDate, formatCurrency } from '@cms/utils/format';

describe('formatDate', () => {
  it('formats date correctly', () => {
    const date = new Date('2026-01-28');
    expect(formatDate(date)).toBe('Jan 28, 2026');
  });

  it('handles invalid date', () => {
    expect(formatDate(null)).toBe('Invalid date');
  });
});
```

---

## 2. Integration Testing

### 2.1 API Route Testing

**Pattern:** Test API routes with mocked database and external services

```ts
// packages/testing/src/utils/api-test.ts
import { createMockRequest, createMockResponse } from './request-helpers';
import { prismaMock } from '../mocks/prisma.mock';

export function createApiTestContext() {
  return {
    prisma: prismaMock,
    createRequest: createMockRequest,
    createResponse: createMockResponse,
    resetMocks: () => {
      vi.clearAllMocks();
    },
  };
}

export async function testApiRoute(
  handler: Function,
  options: {
    method?: string;
    body?: object;
    headers?: Record<string, string>;
    params?: Record<string, string>;
  }
) {
  const request = createMockRequest(options);
  const response = await handler(request, { params: options.params });
  return {
    status: response.status,
    data: await response.json(),
    headers: Object.fromEntries(response.headers.entries()),
  };
}
```

### 2.2 API Route Test Examples

```ts
// Example: Testing a user API route
import { testApiRoute, createApiTestContext } from '@cms/testing';
import { GET, POST } from '@/app/api/users/route';
import { createUserFixture } from '@cms/testing/fixtures';

describe('GET /api/users', () => {
  const ctx = createApiTestContext();

  beforeEach(() => {
    ctx.resetMocks();
  });

  it('returns list of users', async () => {
    const mockUsers = [createUserFixture(), createUserFixture()];
    ctx.prisma.user.findMany.mockResolvedValue(mockUsers);

    const { status, data } = await testApiRoute(GET, {
      method: 'GET',
    });

    expect(status).toBe(200);
    expect(data.users).toHaveLength(2);
  });

  it('returns 401 when unauthenticated', async () => {
    const { status, data } = await testApiRoute(GET, {
      method: 'GET',
      // No auth header
    });

    expect(status).toBe(401);
    expect(data.error).toBe('Unauthorized');
  });
});

describe('POST /api/users', () => {
  const ctx = createApiTestContext();

  it('creates a new user', async () => {
    const newUser = createUserFixture();
    ctx.prisma.user.create.mockResolvedValue(newUser);

    const { status, data } = await testApiRoute(POST, {
      method: 'POST',
      body: { email: 'test@example.com', name: 'Test User' },
      headers: { Authorization: 'Bearer valid-token' },
    });

    expect(status).toBe(201);
    expect(data.user.email).toBe(newUser.email);
  });

  it('validates required fields', async () => {
    const { status, data } = await testApiRoute(POST, {
      method: 'POST',
      body: {}, // Missing required fields
      headers: { Authorization: 'Bearer valid-token' },
    });

    expect(status).toBe(400);
    expect(data.error).toContain('email');
  });
});
```

### 2.3 Database Integration Testing

```ts
// packages/testing/src/utils/db-test.ts
import { PrismaClient } from '@cms/database';

let prisma: PrismaClient;

export async function setupTestDatabase() {
  prisma = new PrismaClient({
    datasources: {
      db: { url: process.env.TEST_DATABASE_URL },
    },
  });
  await prisma.$connect();
  return prisma;
}

export async function cleanupTestDatabase() {
  // Clear all tables in correct order (respect foreign keys)
  const tablenames = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname='public'
  `;
  
  for (const { tablename } of tablenames) {
    if (tablename !== '_prisma_migrations') {
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" CASCADE`);
    }
  }
}

export async function teardownTestDatabase() {
  await prisma.$disconnect();
}
```

### 2.4 Cache Integration Testing

```ts
// Example: Testing cache operations
import { createTestCacheService } from '@cms/testing/mocks/redis.mock';

describe('CacheService', () => {
  const cache = createTestCacheService();

  beforeEach(async () => {
    await cache.clear();
  });

  it('sets and gets values', async () => {
    await cache.set('key', { foo: 'bar' });
    const value = await cache.get('key');
    expect(value).toEqual({ foo: 'bar' });
  });

  it('respects TTL', async () => {
    await cache.set('key', 'value', { ttl: 1 }); // 1 second
    
    await new Promise(r => setTimeout(r, 1100));
    
    const value = await cache.get('key');
    expect(value).toBeNull();
  });
});
```

---

## 3. End-to-End Testing

### 3.1 Playwright Configuration

```ts
// packages/testing/src/config/playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { open: 'never' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
    ['github'],
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3101',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
  },
  projects: [
    // Setup project for auth state
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    
    // Desktop browsers
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      dependencies: ['setup'],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      dependencies: ['setup'],
    },
    
    // Mobile browsers
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
      dependencies: ['setup'],
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
      dependencies: ['setup'],
    },
  ],
  webServer: {
    command: 'yarn dev',
    url: 'http://localhost:3101',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
```

### 3.2 Page Object Models

```ts
// packages/testing/src/e2e/pages/base.page.ts
import { Page, Locator } from '@playwright/test';

export abstract class BasePage {
  constructor(protected page: Page) {}

  abstract readonly url: string;

  async goto() {
    await this.page.goto(this.url);
  }

  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
  }

  async getTitle() {
    return this.page.title();
  }
}

// packages/testing/src/e2e/pages/dashboard.page.ts
import { BasePage } from './base.page';

export class DashboardPage extends BasePage {
  readonly url = '/dashboard';

  // Locators
  get welcomeMessage() {
    return this.page.getByTestId('welcome-message');
  }

  get workspaceSelector() {
    return this.page.getByTestId('workspace-selector');
  }

  get createButton() {
    return this.page.getByRole('button', { name: /create/i });
  }

  get sideNav() {
    return this.page.getByRole('navigation', { name: /sidebar/i });
  }

  // Actions
  async selectWorkspace(name: string) {
    await this.workspaceSelector.click();
    await this.page.getByRole('option', { name }).click();
  }

  async navigateTo(section: string) {
    await this.sideNav.getByRole('link', { name: section }).click();
  }

  async createNewItem() {
    await this.createButton.click();
    await this.page.waitForSelector('[data-testid="create-modal"]');
  }
}
```

### 3.3 E2E Test Examples

```ts
// e2e/dashboard.spec.ts
import { test, expect } from '@playwright/test';
import { DashboardPage } from '@cms/testing/e2e/pages';

test.describe('Dashboard', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.goto();
  });

  test('displays welcome message', async () => {
    await expect(dashboard.welcomeMessage).toBeVisible();
    await expect(dashboard.welcomeMessage).toContainText('Welcome');
  });

  test('allows workspace switching', async () => {
    await dashboard.selectWorkspace('My Workspace');
    await expect(dashboard.workspaceSelector).toContainText('My Workspace');
  });

  test('navigation works correctly', async ({ page }) => {
    await dashboard.navigateTo('Settings');
    await expect(page).toHaveURL(/.*\/settings/);
  });
});
```

### 3.4 Auth State Management

```ts
// e2e/auth.setup.ts
import { test as setup, expect } from '@playwright/test';

const authFile = 'playwright/.auth/user.json';

setup('authenticate', async ({ page }) => {
  // Login via Buildbase SDK (or your auth method)
  await page.goto('/login');
  await page.getByLabel('Email').fill(process.env.TEST_USER_EMAIL!);
  await page.getByLabel('Password').fill(process.env.TEST_USER_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();

  // Wait for redirect to dashboard
  await page.waitForURL('/dashboard');
  
  // Save auth state
  await page.context().storageState({ path: authFile });
});
```

### 3.5 Visual Regression Testing

```ts
// e2e/visual.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Visual Regression', () => {
  test('dashboard matches snapshot', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    
    await expect(page).toHaveScreenshot('dashboard.png', {
      maxDiffPixels: 100,
    });
  });

  test('login page matches snapshot', async ({ page }) => {
    await page.goto('/login');
    
    await expect(page).toHaveScreenshot('login.png', {
      maxDiffPixels: 50,
    });
  });
});
```

---

## 4. Mock Implementations

### 4.1 Prisma Mock

```ts
// packages/testing/src/mocks/prisma.mock.ts
import { PrismaClient } from '@cms/database';
import { DeepMockProxy, mockDeep, mockReset } from 'vitest-mock-extended';

export type MockPrismaClient = DeepMockProxy<PrismaClient>;

export const prismaMock: MockPrismaClient = mockDeep<PrismaClient>();

beforeEach(() => {
  mockReset(prismaMock);
});

// Usage in tests:
// vi.mock('@cms/database', () => ({
//   prisma: prismaMock,
// }));
```

### 4.2 HTTP Mock (MSW)

```ts
// packages/testing/src/mocks/http.mock.ts
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

export const handlers = [
  // Default handlers for common endpoints
  http.get('/api/health', () => {
    return HttpResponse.json({ status: 'ok' });
  }),
];

export const server = setupServer(...handlers);

// Setup in vitest setup file:
// beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
// afterEach(() => server.resetHandlers());
// afterAll(() => server.close());
```

### 4.3 Next.js Mocks

```ts
// packages/testing/src/mocks/next.mock.ts
import { vi } from 'vitest';

export const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
};

export const mockSearchParams = new Map<string, string>();

export const mockHeaders = new Map<string, string>();

export const mockCookies = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
  has: vi.fn(),
  getAll: vi.fn(() => []),
};

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => mockSearchParams,
  usePathname: () => '/',
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

// Mock next/headers
vi.mock('next/headers', () => ({
  headers: () => mockHeaders,
  cookies: () => mockCookies,
}));
```

### 4.4 Buildbase SDK Mock

```ts
// packages/testing/src/mocks/buildbase.mock.ts
import { vi } from 'vitest';

export const mockBuildbaseUser = {
  id: 'user_123',
  email: 'test@example.com',
  name: 'Test User',
  image: null,
};

export const mockBuildbaseWorkspace = {
  id: 'ws_123',
  name: 'Test Workspace',
  slug: 'test-workspace',
};

export const buildbaseMock = {
  auth: {
    getSession: vi.fn().mockResolvedValue({ user: mockBuildbaseUser }),
    signIn: vi.fn(),
    signOut: vi.fn(),
  },
  workspace: {
    getCurrent: vi.fn().mockResolvedValue(mockBuildbaseWorkspace),
    list: vi.fn().mockResolvedValue([mockBuildbaseWorkspace]),
    switch: vi.fn(),
  },
  billing: {
    getSubscription: vi.fn(),
    createCheckout: vi.fn(),
  },
};

vi.mock('@buildbase/sdk', () => ({
  default: buildbaseMock,
  useBuildbase: () => buildbaseMock,
}));
```

---

## 5. Test Fixtures (Factories)

### 5.1 User Fixture

```ts
// packages/testing/src/fixtures/user.fixture.ts
import { faker } from '@faker-js/faker';
import type { User } from '@cms/database';

type UserOverrides = Partial<User>;

export function createUserFixture(overrides: UserOverrides = {}): User {
  return {
    id: faker.string.uuid(),
    sdkUserId: `sdk_${faker.string.alphanumeric(20)}`,
    email: faker.internet.email(),
    name: faker.person.fullName(),
    image: faker.image.avatar(),
    role: 'user',
    currentWorkspaceId: null,
    createdAt: faker.date.past(),
    updatedAt: faker.date.recent(),
    lastLoginAt: faker.date.recent(),
    ...overrides,
  };
}

export function createAdminFixture(overrides: UserOverrides = {}): User {
  return createUserFixture({ role: 'admin', ...overrides });
}

export function createUsersFixture(count: number, overrides: UserOverrides = {}): User[] {
  return Array.from({ length: count }, () => createUserFixture(overrides));
}
```

### 5.2 Workspace Fixture

```ts
// packages/testing/src/fixtures/workspace.fixture.ts
import { faker } from '@faker-js/faker';
import type { Workspace } from '@cms/database';

type WorkspaceOverrides = Partial<Workspace>;

export function createWorkspaceFixture(overrides: WorkspaceOverrides = {}): Workspace {
  const name = overrides.name || faker.company.name();
  return {
    id: faker.string.uuid(),
    sdkWorkspaceId: `ws_${faker.string.alphanumeric(20)}`,
    name,
    slug: faker.helpers.slugify(name).toLowerCase(),
    description: faker.company.catchPhrase(),
    image: faker.image.urlLoremFlickr({ category: 'business' }),
    isActive: true,
    createdAt: faker.date.past(),
    updatedAt: faker.date.recent(),
    ...overrides,
  };
}
```

---

## 6. CI/CD Integration

### 6.1 GitHub Actions Workflow

```yaml
# .github/workflows/test.yml
name: Test

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

env:
  NODE_VERSION: '20'
  DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}

jobs:
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'yarn'
      
      - name: Install dependencies
        run: yarn install --frozen-lockfile
      
      - name: Run unit tests
        run: yarn test:unit --coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
          fail_ci_if_error: true

  integration-tests:
    name: Integration Tests
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      
      redis:
        image: redis:7
        ports:
          - 6379:6379
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'yarn'
      
      - name: Install dependencies
        run: yarn install --frozen-lockfile
      
      - name: Setup database
        run: |
          yarn db:generate
          yarn db:push
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
      
      - name: Run integration tests
        run: yarn test:integration
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
          REDIS_URL: redis://localhost:6379

  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'yarn'
      
      - name: Install dependencies
        run: yarn install --frozen-lockfile
      
      - name: Install Playwright
        run: npx playwright install --with-deps
      
      - name: Build apps
        run: yarn build
      
      - name: Run E2E tests
        run: yarn test:e2e
        env:
          BASE_URL: http://localhost:3101
      
      - name: Upload test results
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
```

---

## 7. Scripts & Commands

### 7.1 Package Scripts

```json
{
  "scripts": {
    "test": "vitest",
    "test:unit": "vitest run --config vitest.unit.config.ts",
    "test:integration": "vitest run --config vitest.integration.config.ts",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:coverage": "vitest run --coverage",
    "test:watch": "vitest watch",
    "seed": "tsx src/scripts/seed.ts",
    "reset-db": "tsx src/scripts/reset-db.ts"
  }
}
```

### 7.2 Root Package Scripts

```json
{
  "scripts": {
    "test": "turbo run test",
    "test:unit": "turbo run test:unit",
    "test:integration": "turbo run test:integration",
    "test:e2e": "turbo run test:e2e",
    "test:coverage": "turbo run test:coverage"
  }
}
```

---

## 8. Test Coverage Requirements

| Category | Minimum Coverage | Target Coverage |
|----------|-----------------|-----------------|
| Statements | 80% | 90% |
| Branches | 75% | 85% |
| Functions | 80% | 90% |
| Lines | 80% | 90% |

### Coverage Exclusions
- Configuration files (`*.config.*`)
- Type definitions (`*.d.ts`)
- Generated code (`generated/`)
- Test files (`*.test.*`, `*.spec.*`)
- Mock files (`mocks/`)

---

## 9. Best Practices

### 9.1 Test Naming Convention
```
describe('[ComponentName]', () => {
  describe('[methodName or scenario]', () => {
    it('should [expected behavior] when [condition]', () => {});
  });
});
```

### 9.2 AAA Pattern
```ts
it('should create user when valid data provided', async () => {
  // Arrange
  const userData = createUserFixture();
  
  // Act
  const result = await createUser(userData);
  
  // Assert
  expect(result).toMatchObject(userData);
});
```

### 9.3 Test Isolation
- Each test should be independent
- Use `beforeEach` to reset state
- Never rely on test execution order
- Clean up side effects in `afterEach`

### 9.4 Async Testing
```ts
// ✅ Good
it('handles async operations', async () => {
  await expect(asyncOperation()).resolves.toBe('result');
});

// ✅ Good for errors
it('handles async errors', async () => {
  await expect(failingOperation()).rejects.toThrow('error');
});

// ❌ Bad - no await
it('handles async operations', () => {
  expect(asyncOperation()).resolves.toBe('result'); // Might not wait
});
```

---

## 10. Implementation Phases

### Phase 1: Foundation (Week 1)
- [ ] Package setup with Vitest config
- [ ] Basic mocks (Prisma, Next.js)
- [ ] User & Workspace fixtures
- [ ] Custom render with providers

### Phase 2: API Testing (Week 2)
- [ ] API route test utilities
- [ ] HTTP mock with MSW
- [ ] Integration test setup
- [ ] Example API tests

### Phase 3: E2E Setup (Week 3)
- [ ] Playwright configuration
- [ ] Page Object Models
- [ ] Auth state management
- [ ] Basic E2E tests

### Phase 4: CI/CD & Polish (Week 4)
- [ ] GitHub Actions workflows
- [ ] Coverage reporting
- [ ] Documentation
- [ ] Example tests for all apps

---

## Approval

- [ ] **Dharmendra** — Plan Approved
- [ ] **Ready for Implementation**

---

*Generated: 2026-01-28*
