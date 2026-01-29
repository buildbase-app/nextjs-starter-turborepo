# PRD: Phase 3 - Project Manager Enhancements

## Overview

Phase 3 adds essential features to make the project manager production-ready: filtering, activity tracking, subtasks, dashboard, notifications, and time tracking.

---

## Feature 1: Filters & Search

### Goal

Allow users to quickly find tasks across boards using multiple filter criteria.

### Requirements

**API:**

- `GET /api/tasks` already exists — extend with query params:
  - `?q=<search>` — full-text search in title/description
  - `?assigneeId=<id>` — filter by assignee
  - `?labelIds=<id1,id2>` — filter by labels (OR match)
  - `?priority=<low|medium|high|urgent>` — filter by priority
  - `?status=<columnId>` — filter by column/status
  - `?dueBefore=<date>` — due date before
  - `?dueAfter=<date>` — due date after
  - `?sprintId=<id>` — filter by sprint

**UI:**

- Filter bar above Kanban board with:
  - Search input (debounced, 300ms)
  - Assignee dropdown (multi-select)
  - Label dropdown (multi-select)
  - Priority dropdown (multi-select)
  - Due date range picker
- "Clear filters" button
- Show filter count badge when active
- Persist filters in URL query params (shareable)

**Files to create/modify:**

- `apps/user/src/components/board/FilterBar.tsx` (new)
- `apps/user/src/app/api/tasks/route.ts` (extend GET)
- `apps/user/src/app/(app)/projects/[id]/page.tsx` (integrate FilterBar)

---

## Feature 2: Activity Log

### Goal

Track and display all changes made to tasks for audit and transparency.

### Requirements

**Database (Prisma):**

```prisma
model Activity {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  taskId      String   @db.ObjectId
  task        Task     @relation(fields: [taskId], references: [id], onDelete: Cascade)
  userId      String   @db.ObjectId
  user        User     @relation(fields: [userId], references: [id])
  action      String   // created, updated, moved, commented, assigned, etc.
  field       String?  // which field changed (title, status, priority, etc.)
  oldValue    String?  // previous value (JSON string if complex)
  newValue    String?  // new value
  createdAt   DateTime @default(now())
}
```

**API:**

- `GET /api/tasks/[id]/activity` — list activity for a task
- Auto-log activity on task create/update/delete/move/comment

**UI:**

- Activity tab in TaskModal showing timeline of changes
- Each entry: "[User] [action] [field] from [old] to [new] • [time ago]"
- Icons per action type (edit, move, comment, assign)

**Files to create/modify:**

- `packages/database/prisma/schema/activity.prisma` (new)
- `apps/user/src/app/api/tasks/[id]/activity/route.ts` (new)
- `apps/user/src/app/api/tasks/[id]/route.ts` (add activity logging)
- `apps/user/src/app/api/tasks/route.ts` (add activity logging on create)
- `apps/user/src/components/board/TaskModal.tsx` (add Activity tab)
- `apps/user/src/components/board/ActivityTimeline.tsx` (new)

---

## Feature 3: Subtasks/Checklists

### Goal

Allow breaking down tasks into smaller checklist items.

### Requirements

**Database (Prisma):**

```prisma
model Subtask {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  taskId      String   @db.ObjectId
  task        Task     @relation(fields: [taskId], references: [id], onDelete: Cascade)
  title       String
  completed   Boolean  @default(false)
  position    Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

**API:**

- `GET /api/tasks/[id]/subtasks` — list subtasks
- `POST /api/tasks/[id]/subtasks` — create subtask
- `PUT /api/subtasks/[id]` — update (title, completed, position)
- `DELETE /api/subtasks/[id]` — delete subtask

**UI:**

- Subtasks section in TaskModal
- Add subtask input (Enter to add)
- Checkbox to toggle completion
- Drag to reorder
- Delete button on hover
- Progress bar showing X/Y completed
- TaskCard shows subtask progress (e.g., "3/5 ✓")

**Files to create/modify:**

- `packages/database/prisma/schema/subtask.prisma` (new)
- `apps/user/src/app/api/tasks/[id]/subtasks/route.ts` (new)
- `apps/user/src/app/api/subtasks/[id]/route.ts` (new)
- `apps/user/src/components/board/SubtaskList.tsx` (new)
- `apps/user/src/components/board/TaskModal.tsx` (integrate subtasks)
- `apps/user/src/components/board/TaskCard.tsx` (show progress)

---

## Feature 4: Dashboard

### Goal

Provide project overview with stats and charts.

### Requirements

**API:**

- `GET /api/projects/[id]/stats` — returns:
  ```json
  {
    "totalTasks": 45,
    "completedTasks": 12,
    "tasksByStatus": { "todo": 20, "in-progress": 13, "done": 12 },
    "tasksByPriority": { "low": 10, "medium": 20, "high": 10, "urgent": 5 },
    "tasksByAssignee": [{ "user": {...}, "count": 15 }],
    "overdueTasks": 3,
    "dueSoon": 5,  // due within 7 days
    "recentActivity": [...],  // last 10 activities
    "sprintProgress": { "total": 20, "completed": 8 }  // if active sprint
  }
  ```

**UI:**

- Dashboard tab on project page (alongside Board, Sprint views)
- Stat cards: Total tasks, Completed, Overdue, Due soon
- Charts (use recharts or simple CSS):
  - Tasks by status (pie/donut)
  - Tasks by priority (bar)
  - Tasks by assignee (horizontal bar)
- Sprint burndown (if active sprint)
- Recent activity feed

**Files to create/modify:**

- `apps/user/src/app/api/projects/[id]/stats/route.ts` (new)
- `apps/user/src/components/dashboard/ProjectDashboard.tsx` (new)
- `apps/user/src/components/dashboard/StatCard.tsx` (new)
- `apps/user/src/components/dashboard/TaskChart.tsx` (new)
- `apps/user/src/app/(app)/projects/[id]/page.tsx` (add Dashboard tab)

---

## Feature 5: Notifications

### Goal

Alert users about important task events.

### Requirements

**Database (Prisma):**

```prisma
model Notification {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  userId      String   @db.ObjectId
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  type        String   // assigned, mentioned, due_soon, comment, etc.
  title       String
  message     String
  link        String?  // URL to navigate to
  taskId      String?  @db.ObjectId
  projectId   String?  @db.ObjectId
  read        Boolean  @default(false)
  createdAt   DateTime @default(now())
}
```

**API:**

- `GET /api/notifications` — list user's notifications (paginated)
- `PUT /api/notifications/[id]` — mark as read
- `PUT /api/notifications/read-all` — mark all as read
- `DELETE /api/notifications/[id]` — delete notification

**Triggers (create notifications when):**

- Task assigned to user
- Mentioned in comment (@username)
- Comment on user's task
- Task due in 24 hours (via cron/scheduled job)
- Task overdue

**UI:**

- Bell icon in header with unread count badge
- Dropdown showing recent notifications
- Click to navigate to task
- "Mark all read" button
- Full notifications page at `/notifications`

**Files to create/modify:**

- `packages/database/prisma/schema/notification.prisma` (new)
- `apps/user/src/app/api/notifications/route.ts` (new)
- `apps/user/src/app/api/notifications/[id]/route.ts` (new)
- `apps/user/src/app/api/notifications/read-all/route.ts` (new)
- `apps/user/src/components/notifications/NotificationBell.tsx` (new)
- `apps/user/src/components/notifications/NotificationDropdown.tsx` (new)
- `apps/user/src/app/(app)/notifications/page.tsx` (new)
- Modify task/comment APIs to trigger notifications

---

## Feature 6: Time Tracking

### Goal

Allow users to log time spent on tasks.

### Requirements

**Database (Prisma):**

```prisma
model TimeEntry {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  taskId      String   @db.ObjectId
  task        Task     @relation(fields: [taskId], references: [id], onDelete: Cascade)
  userId      String   @db.ObjectId
  user        User     @relation(fields: [userId], references: [id])
  minutes     Int      // duration in minutes
  description String?  // what was done
  date        DateTime // when the work was done
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

Also add to Task:

```prisma
model Task {
  // ... existing fields
  estimatedMinutes Int?  // estimated time
  timeEntries      TimeEntry[]
}
```

**API:**

- `GET /api/tasks/[id]/time` — list time entries for task
- `POST /api/tasks/[id]/time` — log time entry
- `PUT /api/time/[id]` — update entry
- `DELETE /api/time/[id]` — delete entry
- `GET /api/projects/[id]/time-report` — time report by user/task

**UI:**

- Time section in TaskModal:
  - Estimated time input (hours:minutes)
  - "Log time" button opens mini form (duration, description, date)
  - List of time entries
  - Total logged vs estimated progress bar
- TaskCard shows time indicator if has entries
- Project time report page (optional)

**Files to create/modify:**

- `packages/database/prisma/schema/time-entry.prisma` (new)
- `packages/database/prisma/schema/task.prisma` (add estimatedMinutes)
- `apps/user/src/app/api/tasks/[id]/time/route.ts` (new)
- `apps/user/src/app/api/time/[id]/route.ts` (new)
- `apps/user/src/components/board/TimeTracker.tsx` (new)
- `apps/user/src/components/board/TaskModal.tsx` (integrate time tracking)

---

## Implementation Order

1. **Subtasks/Checklists** — Low complexity, high value
2. **Filters & Search** — Essential for usability
3. **Activity Log** — Foundation for notifications
4. **Time Tracking** — Standalone, no dependencies
5. **Dashboard** — Needs activity data
6. **Notifications** — Depends on activity log patterns

---

## Tech Stack Reference

- **Framework:** Next.js 16 (App Router)
- **Database:** MongoDB via Prisma
- **Auth:** `getServerUser()` from `@/lib/auth`
- **Styling:** Tailwind CSS
- **Icons:** lucide-react
- **Drag & Drop:** @dnd-kit (already installed)
- **Charts:** recharts (install if needed)

---

## Notes

- All APIs must use `getServerUser()` for auth
- Follow existing code patterns in `apps/user/src/`
- Use existing UI components where possible
- Keep consistent with current design system
