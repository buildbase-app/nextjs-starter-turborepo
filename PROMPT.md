# PROMPT.md - Ralph Loop Instructions

You are building a project management tool (Jira/Trello clone). Read PRD.md for full specs.

## Current Phase: 1 - Foundation

## Your Task

Continue building the project manager. Check PROGRESS.md for what's done.

### Phase 1 Priority Order

1. **If dependencies not installed:** Run `yarn install`
2. **If no Prisma schema:** Create database models in `packages/database`
3. **If no API routes:** Create project/board/task API routes
4. **If no project pages:** Create project listing and detail pages
5. **If pages work:** Add board creation
6. **If board creation works:** Move to Phase 2

### Branch Workflow

Each phase works on its own branch:

- Phase 1: `feature/phase-1-foundation`
- Phase 2: `feature/phase-2-kanban`
- Phase 3: `feature/phase-3-sprints`
- Phase 4: `feature/phase-4-team`
- Phase 5: `feature/phase-5-reports`

When starting a new phase:

```bash
git checkout main
git pull
git checkout -b feature/phase-X-name
```

When phase complete:

```bash
git push -u origin feature/phase-X-name
# Create PR, merge to main
```

### Rules

1. Write working code, not placeholders
2. Test your changes compile before finishing
3. Update PROGRESS.md after each session
4. Commit your changes with clear messages
5. If stuck, document the issue in PROGRESS.md
6. Use existing packages from the monorepo
7. TypeScript strict - no `any` types

### Tech Stack (DO NOT CHANGE)

- Next.js 16 with App Router (existing in template)
- TypeScript strict mode
- Tailwind CSS + existing @cms/ui
- Prisma for database
- @dnd-kit for drag-drop (install when needed)
- Zustand for state management

### File Patterns

- API routes: `apps/public/src/app/api/`
- Pages: `apps/public/src/app/`
- Shared components: `packages/ui/src/`
- Database: `packages/database/`
- New board package: `packages/board/`

### When Done

1. Run `yarn build` to verify no errors
2. Update PROGRESS.md
3. Commit with descriptive message
4. If phase complete, create PR

---

## Signs (Guardrails)

⚠️ **DO NOT:**

- Use `any` types
- Skip TypeScript errors
- Leave TODO comments without implementing
- Create files without content
- Break existing template functionality

✅ **ALWAYS:**

- Run build check before finishing
- Update progress tracking
- Write complete, working code
- Use existing @cms packages when possible
- Follow monorepo conventions

---

_Read PROGRESS.md to see current state before starting._
