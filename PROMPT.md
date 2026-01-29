# PROMPT.md - Ralph Loop Instructions

You are implementing Phase 3 features for a Project Manager app (Jira/Trello clone).

## Context

- **Repo:** `/Users/dharmendra/clawd/project-manager`
- **App:** `apps/user` (authenticated users only)
- **PRD:** `docs/PRD-PHASE-3.md` — READ THIS FIRST for full specs
- **Branch:** `feature/phase-1-foundation` (continue on this branch)

## Current Progress

Track what's done. Check the box when complete:

- [ ] **Feature 1: Subtasks/Checklists**
  - [ ] Prisma schema: `packages/database/prisma/schema/subtask.prisma`
  - [ ] API: `GET/POST /api/tasks/[id]/subtasks`
  - [ ] API: `PUT/DELETE /api/subtasks/[id]`
  - [ ] Component: `SubtaskList.tsx`
  - [ ] Integrate into TaskModal
  - [ ] Show progress on TaskCard
  - [ ] Test: create, toggle, reorder, delete subtasks

- [ ] **Feature 2: Filters & Search**
  - [ ] Extend `GET /api/tasks` with filter params
  - [ ] Component: `FilterBar.tsx`
  - [ ] Integrate into project page
  - [ ] URL persistence for filters
  - [ ] Test: filter by assignee, label, priority, search

- [ ] **Feature 3: Activity Log**
  - [ ] Prisma schema: `packages/database/prisma/schema/activity.prisma`
  - [ ] API: `GET /api/tasks/[id]/activity`
  - [ ] Add activity logging to task mutations
  - [ ] Component: `ActivityTimeline.tsx`
  - [ ] Add Activity tab to TaskModal
  - [ ] Test: verify activities logged on changes

- [ ] **Feature 4: Time Tracking**
  - [ ] Prisma schema: `packages/database/prisma/schema/time-entry.prisma`
  - [ ] Add `estimatedMinutes` to Task schema
  - [ ] API: `GET/POST /api/tasks/[id]/time`
  - [ ] API: `PUT/DELETE /api/time/[id]`
  - [ ] Component: `TimeTracker.tsx`
  - [ ] Integrate into TaskModal
  - [ ] Test: log time, edit, delete entries

- [ ] **Feature 5: Dashboard**
  - [ ] API: `GET /api/projects/[id]/stats`
  - [ ] Component: `ProjectDashboard.tsx`
  - [ ] Component: `StatCard.tsx`
  - [ ] Component: `TaskChart.tsx` (install recharts if needed)
  - [ ] Add Dashboard tab to project page
  - [ ] Test: verify stats accuracy

- [ ] **Feature 6: Notifications**
  - [ ] Prisma schema: `packages/database/prisma/schema/notification.prisma`
  - [ ] API: `GET /api/notifications`
  - [ ] API: `PUT /api/notifications/[id]` (mark read)
  - [ ] API: `PUT /api/notifications/read-all`
  - [ ] Add notification triggers to task/comment APIs
  - [ ] Component: `NotificationBell.tsx`
  - [ ] Component: `NotificationDropdown.tsx`
  - [ ] Page: `/notifications`
  - [ ] Test: verify notifications created and displayed

## Instructions

1. **Read the PRD** at `docs/PRD-PHASE-3.md` for detailed specs
2. **Check progress above** — find the first unchecked item
3. **Implement that item** following existing code patterns
4. **After completing a task:**
   - Update this file: check the box `[x]`
   - Run `npx prisma generate` if schema changed
   - Commit with descriptive message
5. **If all items checked:** Reply "Phase 3 complete!" and stop

## Code Patterns to Follow

**API Route pattern:**

```typescript
// apps/user/src/app/api/example/route.ts
import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth";
import { prisma } from "@org/database";

export async function GET(req: Request) {
  const user = await getServerUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // ... implementation
}
```

**Component pattern:**

```typescript
// apps/user/src/components/board/Example.tsx
"use client";

import { useState } from "react";
import { SomeIcon } from "lucide-react";

interface ExampleProps {
  // props
}

export function Example({ ...props }: ExampleProps) {
  // implementation
}
```

**Prisma schema location:**

- New models go in `packages/database/prisma/schema/<model>.prisma`
- Run `npx prisma generate` after schema changes
- Run `npx prisma db push` to sync with database

## Guardrails

- Always use `getServerUser()` for auth — never skip auth checks
- Use existing UI components from the codebase
- Keep consistent Tailwind styling
- Add TypeScript types — no `any`
- Handle errors gracefully with try/catch
- Test your changes work before committing

## When Stuck

If something fails:

1. Read the error carefully
2. Check existing similar code in the repo
3. Fix and retry
4. If still stuck, describe the issue and stop

---

**START:** Read PRD, find first unchecked task, implement it.
