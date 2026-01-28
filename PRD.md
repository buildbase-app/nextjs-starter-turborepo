# Project Manager PRD

## Product Overview

**Name:** ProjectFlow (working title)
**Type:** Project management tool (Jira/Trello hybrid)
**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS, Prisma, PostgreSQL
**Base:** Forked from cms-monorepo-template

## Vision

A modern project management application with Kanban boards, sprints, issues, and team collaboration. Think Jira's power with Trello's simplicity.

---

## Core Features

### Phase 1: Foundation (Branch: `feature/phase-1-foundation`)

#### 1.1 Project Structure

- [ ] Set up database schema with Prisma
- [ ] Create API routes for projects, boards, tasks
- [ ] Basic authentication (use existing auth from template)
- [ ] Project CRUD operations

#### 1.2 Data Models

```prisma
model Project {
  id          String   @id @default(cuid())
  name        String
  key         String   @unique // e.g., "PROJ"
  description String?
  boards      Board[]
  members     ProjectMember[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Board {
  id        String   @id @default(cuid())
  name      String
  type      BoardType // KANBAN, SCRUM
  project   Project  @relation(fields: [projectId], references: [id])
  projectId String
  columns   Column[]
  sprints   Sprint[]
}

model Column {
  id       String @id @default(cuid())
  name     String
  order    Int
  board    Board  @relation(fields: [boardId], references: [id])
  boardId  String
  tasks    Task[]
}

model Task {
  id          String     @id @default(cuid())
  key         String     // e.g., "PROJ-123"
  title       String
  description String?
  status      TaskStatus
  priority    Priority
  type        TaskType
  column      Column     @relation(fields: [columnId], references: [id])
  columnId    String
  assignee    User?      @relation(fields: [assigneeId], references: [id])
  assigneeId  String?
  reporter    User       @relation(fields: [reporterId], references: [id])
  reporterId  String
  sprint      Sprint?    @relation(fields: [sprintId], references: [id])
  sprintId    String?
  labels      Label[]
  comments    Comment[]
  attachments Attachment[]
  subtasks    Task[]     @relation("Subtasks")
  parent      Task?      @relation("Subtasks", fields: [parentId], references: [id])
  parentId    String?
  storyPoints Int?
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

enum TaskStatus {
  TODO
  IN_PROGRESS
  IN_REVIEW
  DONE
}

enum BoardType {
  KANBAN
  SCRUM
}
```

### Phase 2: Kanban Board (Branch: `feature/phase-2-kanban`)

#### 2.1 Board UI

- [ ] Kanban board view with columns
- [ ] Drag & drop tasks between columns
- [ ] Task cards with key info (title, assignee, priority)
- [ ] Quick create task inline
- [ ] Column customization (add/remove/rename)

#### 2.2 Task Details

- [ ] Task detail modal/drawer
- [ ] Edit title, description (rich text)
- [ ] Assign users
- [ ] Set priority, labels
- [ ] Add comments
- [ ] Upload attachments
- [ ] Activity log

### Phase 3: Sprint Management (Branch: `feature/phase-3-sprints`)

#### 3.1 Sprint Features

- [ ] Create/edit sprints
- [ ] Sprint backlog view
- [ ] Move tasks to/from sprints
- [ ] Sprint planning view
- [ ] Active sprint board
- [ ] Sprint completion

#### 3.2 Backlog

- [ ] Product backlog list
- [ ] Drag to reorder
- [ ] Bulk actions
- [ ] Story points estimation

### Phase 4: Team & Collaboration (Branch: `feature/phase-4-team`)

#### 4.1 Team Management

- [ ] Invite team members
- [ ] Role-based permissions (Admin, Member, Viewer)
- [ ] User avatars and profiles
- [ ] @mentions in comments

#### 4.2 Notifications

- [ ] In-app notifications
- [ ] Email notifications (optional)
- [ ] Activity feed

### Phase 5: Dashboard & Reports (Branch: `feature/phase-5-reports`)

#### 5.1 Dashboard

- [ ] Project overview
- [ ] My tasks
- [ ] Recent activity
- [ ] Quick stats

#### 5.2 Reports

- [ ] Burndown chart (Scrum)
- [ ] Velocity chart
- [ ] Cumulative flow diagram
- [ ] Time tracking (optional)

---

## Technical Architecture

### Using Existing Packages

From cms-monorepo-template:

- `@cms/ui` - UI components (extend with board-specific)
- `@cms/database` - Prisma setup (add new models)
- `apps/public` - Transform to main app
- `apps/admin` - Project admin panel

### New Packages to Create

```
packages/
├── board/              # Kanban board components
│   ├── KanbanBoard.tsx
│   ├── Column.tsx
│   ├── TaskCard.tsx
│   └── DragContext.tsx
├── tasks/              # Task management
│   ├── TaskDetail.tsx
│   ├── TaskForm.tsx
│   └── TaskList.tsx
└── sprints/            # Sprint features
    ├── SprintBoard.tsx
    ├── Backlog.tsx
    └── SprintPlanning.tsx
```

### API Structure

```
apps/public/src/app/api/
├── projects/
│   ├── route.ts           # GET, POST
│   └── [id]/
│       ├── route.ts       # GET, PUT, DELETE
│       ├── boards/
│       └── members/
├── boards/
│   └── [id]/
│       ├── route.ts
│       └── columns/
├── tasks/
│   └── [id]/
│       ├── route.ts
│       ├── comments/
│       └── attachments/
└── sprints/
```

---

## Success Metrics

- [ ] Create project and board in < 1 minute
- [ ] Drag & drop feels snappy (< 100ms feedback)
- [ ] Task creation takes < 10 seconds
- [ ] Board loads with 100+ tasks smoothly
- [ ] Mobile responsive

---

## Timeline

| Phase   | Branch                     | Duration | Deliverable         |
| ------- | -------------------------- | -------- | ------------------- |
| Phase 1 | feature/phase-1-foundation | 2-3 days | Database + API      |
| Phase 2 | feature/phase-2-kanban     | 3-4 days | Kanban board        |
| Phase 3 | feature/phase-3-sprints    | 2-3 days | Sprint management   |
| Phase 4 | feature/phase-4-team       | 2-3 days | Team features       |
| Phase 5 | feature/phase-5-reports    | 2-3 days | Dashboard & reports |

---

## Branch Strategy

1. Each phase gets its own feature branch
2. Complete phase → PR to main → Deploy preview
3. Merge to main when phase complete
4. Tag releases: v0.1.0 (Phase 1), v0.2.0 (Phase 2), etc.

---

_PRD Version: 1.0_
_Created: 2026-01-29_
