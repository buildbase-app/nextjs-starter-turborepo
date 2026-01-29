# PROMPT.md - Ralph Loop Instructions

You are building a project management tool (Jira/Trello clone). Read PRD.md for full specs.

## ⚠️ CRITICAL ARCHITECTURE RULE

| App           | Purpose                            | Build Here                 |
| ------------- | ---------------------------------- | -------------------------- |
| `apps/public` | Landing page, marketing ONLY       | ❌ NO project features     |
| `apps/user`   | Project management (boards, tasks) | ✅ YES - all features here |
| `apps/admin`  | Admin panel                        | Only admin stuff           |

**All project/board/task features go in `apps/user`, NOT `apps/public`!**

---

## Current Phase: 1 - Foundation

## Your Task

Continue building the project manager. Check PROGRESS.md for what's done.

### Phase 1 Priority Order

1. **If dependencies not installed:** Run `yarn install`
2. **If no Prisma schema:** Add models to `packages/database/prisma/schema.prisma`
3. **If no API routes:** Create in `apps/user/src/app/api/`
4. **If no project pages:** Create in `apps/user/src/app/(dashboard)/projects/`
5. **If no landing page:** Update `apps/public` with marketing content
6. **If all above done:** Move to Phase 2

### File Locations (FOLLOW STRICTLY!)

```
# Database models
packages/database/prisma/schema.prisma

# API routes (authenticated)
apps/user/src/app/api/
├── projects/
├── boards/
├── tasks/
└── sprints/

# User dashboard pages
apps/user/src/app/(dashboard)/
├── page.tsx              # Dashboard home
├── projects/             # All project pages
└── settings/

# Public landing page
apps/public/src/app/
├── page.tsx              # Landing page
└── (marketing pages)

# Shared packages
packages/board/           # Kanban components (create in Phase 2)
packages/ui/              # Existing UI components
```

### Rules

1. Write working code, not placeholders
2. Test your changes compile before finishing
3. Update PROGRESS.md after each session
4. Commit your changes with clear messages
5. **NEVER put project management in apps/public**
6. Use existing @cms packages where possible
7. TypeScript strict - no `any` types

### Tech Stack (DO NOT CHANGE)

- Next.js 16 with App Router
- TypeScript strict mode
- Tailwind CSS + @cms/ui
- Prisma for database
- @dnd-kit for drag-drop (install when needed)
- Zustand for state management

### When Done

1. Run `yarn build` to verify no errors
2. Update PROGRESS.md
3. Commit with descriptive message
4. If phase complete, create PR

---

## Signs (Guardrails)

⚠️ **DO NOT:**

- Put project management features in `apps/public`
- Use `any` types
- Skip TypeScript errors
- Leave TODO comments without implementing
- Break existing template functionality

✅ **ALWAYS:**

- Build project features in `apps/user`
- Run build check before finishing
- Update progress tracking
- Write complete, working code
- Use existing @cms packages

---

_Read PROGRESS.md to see current state before starting._
