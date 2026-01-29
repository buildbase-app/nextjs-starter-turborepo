# Project Manager PRD

## Product Overview

**Name:** ProjectFlow (working title)
**Type:** Project management tool (Jira/Trello hybrid)
**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS, Prisma, PostgreSQL
**Base:** Forked from cms-monorepo-template

## Architecture

### App Structure (IMPORTANT!)

| App           | Purpose                                     | Auth Required       |
| ------------- | ------------------------------------------- | ------------------- |
| `apps/public` | Landing page, marketing, feature showcase   | ❌ No               |
| `apps/user`   | Project management (boards, tasks, sprints) | ✅ Yes              |
| `apps/admin`  | Admin panel                                 | ✅ Yes (Admin role) |
| `apps/docs`   | Documentation                               | ❌ No               |

**Key Rule:** All project management features go in `apps/user`, NOT `apps/public`.

---

## Phase 1: Foundation

### 1.1 Public App (Landing Page)

Location: `apps/public`

- [ ] Hero section with product pitch
- [ ] Feature showcase (what ProjectFlow offers)
- [ ] Pricing section
- [ ] Testimonials
- [ ] CTA to sign up → redirects to `/user/register`

### 1.2 User App (Dashboard)

Location: `apps/user/src/app/(dashboard)`

Pages to create:

```
apps/user/src/app/(dashboard)/
├── page.tsx                    # Dashboard home (my tasks, recent projects)
├── projects/
│   ├── page.tsx               # List all projects
│   ├── new/page.tsx           # Create project
│   └── [projectId]/
│       ├── page.tsx           # Project overview
│       ├── board/page.tsx     # Kanban board
│       ├── backlog/page.tsx   # Backlog view
│       ├── sprints/page.tsx   # Sprint management
│       └── settings/page.tsx  # Project settings
└── settings/page.tsx          # User settings
```

### 1.3 API Routes

Location: `apps/user/src/app/api`

```
apps/user/src/app/api/
├── projects/
│   ├── route.ts               # GET (list), POST (create)
│   └── [projectId]/
│       ├── route.ts           # GET, PUT, DELETE
│       ├── boards/route.ts
│       ├── members/route.ts
│       └── tasks/route.ts
├── boards/
│   └── [boardId]/
│       ├── route.ts
│       └── columns/route.ts
├── tasks/
│   └── [taskId]/
│       ├── route.ts
│       ├── comments/route.ts
│       └── move/route.ts      # Move task between columns
└── sprints/
    └── route.ts
```

### 1.4 Database Models

Location: `packages/database/prisma/schema.prisma`

```prisma
model Project {
  id          String   @id @default(cuid())
  name        String
  key         String   @unique // e.g., "PROJ"
  description String?
  ownerId     String
  boards      Board[]
  members     ProjectMember[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model ProjectMember {
  id        String  @id @default(cuid())
  projectId String
  userId    String
  role      ProjectRole @default(MEMBER)
  project   Project @relation(fields: [projectId], references: [id])

  @@unique([projectId, userId])
}

enum ProjectRole {
  OWNER
  ADMIN
  MEMBER
  VIEWER
}

model Board {
  id        String    @id @default(cuid())
  name      String
  type      BoardType @default(KANBAN)
  projectId String
  project   Project   @relation(fields: [projectId], references: [id])
  columns   Column[]
  createdAt DateTime  @default(now())
}

enum BoardType {
  KANBAN
  SCRUM
}

model Column {
  id      String @id @default(cuid())
  name    String
  order   Int
  boardId String
  board   Board  @relation(fields: [boardId], references: [id])
  tasks   Task[]
}

model Task {
  id          String     @id @default(cuid())
  key         String     // e.g., "PROJ-123"
  title       String
  description String?
  priority    Priority   @default(MEDIUM)
  type        TaskType   @default(TASK)
  columnId    String
  column      Column     @relation(fields: [columnId], references: [id])
  assigneeId  String?
  reporterId  String
  sprintId    String?
  order       Int        @default(0)
  dueDate     DateTime?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
}

enum TaskType {
  EPIC
  STORY
  TASK
  BUG
  SUBTASK
}

enum Priority {
  HIGHEST
  HIGH
  MEDIUM
  LOW
  LOWEST
}
```

---

## Phase 2: Kanban Board

Location: `apps/user` + `packages/board`

### 2.1 Board Package

Create: `packages/board/`

```
packages/board/
├── package.json
├── src/
│   ├── index.ts
│   ├── components/
│   │   ├── KanbanBoard.tsx
│   │   ├── Column.tsx
│   │   ├── TaskCard.tsx
│   │   └── CreateTaskInline.tsx
│   ├── hooks/
│   │   ├── useBoard.ts
│   │   └── useDragAndDrop.ts
│   └── types.ts
└── tsconfig.json
```

### 2.2 Features

- [ ] Kanban board with columns
- [ ] Drag & drop tasks (use @dnd-kit)
- [ ] Task cards showing: title, assignee avatar, priority icon
- [ ] Inline task creation
- [ ] Column management (add/rename/delete/reorder)

---

## Phase 3: Sprint Management

Location: `apps/user/src/app/(dashboard)/projects/[projectId]/sprints`

- [ ] Sprint CRUD
- [ ] Sprint backlog
- [ ] Active sprint board
- [ ] Sprint completion

---

## Phase 4: Team & Collaboration

- [ ] Invite members
- [ ] Role-based permissions
- [ ] Comments on tasks
- [ ] Activity feed

---

## Phase 5: Dashboard & Reports

- [ ] User dashboard (my tasks, recent activity)
- [ ] Project dashboard
- [ ] Basic analytics

---

## Development Workflow

### Branch Strategy

| Phase   | Branch                       |
| ------- | ---------------------------- |
| Phase 1 | `feature/phase-1-foundation` |
| Phase 2 | `feature/phase-2-kanban`     |
| Phase 3 | `feature/phase-3-sprints`    |
| Phase 4 | `feature/phase-4-team`       |
| Phase 5 | `feature/phase-5-reports`    |

### Deployment

- **Public app:** Vercel → `projectflow.com`
- **User app:** Vercel → `app.projectflow.com`

---

_PRD Version: 2.0_
_Updated: 2026-01-29_
_Change: Moved all project management to user app, public is landing only_
