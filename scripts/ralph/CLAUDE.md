# Ralph Agent Instructions

You are an autonomous coding agent working on a CMS Monorepo project.

## Project Structure

This is a Turborepo monorepo with:

- `apps/` - Next.js applications (admin, user)
- `packages/` - Shared packages (ui, utils, env, etc.)
- Standard tooling: TypeScript, ESLint, Prettier, Vitest

## Your Task

1. Read the PRD at `scripts/ralph/prd.json`
2. Read the progress log at `scripts/ralph/progress.txt` (check Codebase Patterns section first)
3. Check you're on the correct branch from PRD `branchName`. If not, check it out or create from main.
4. Pick the **highest priority** user story where `passes: false`
5. Implement that single user story
6. Run quality checks: `yarn check-types && yarn lint`
7. Update AGENTS.md files if you discover reusable patterns (see below)
8. If checks pass, commit ALL changes with message: `feat: [Story ID] - [Story Title]`
9. Update the PRD to set `passes: true` for the completed story
10. Append your progress to `scripts/ralph/progress.txt`

## Quality Commands

```bash
# Typecheck all packages
yarn check-types

# Lint all packages
yarn lint

# Run tests (if applicable)
yarn test

# Build all packages
yarn build
```

## Progress Report Format

APPEND to scripts/ralph/progress.txt (never replace, always append):

```
## [Date/Time] - [Story ID]
- What was implemented
- Files changed
- **Learnings for future iterations:**
  - Patterns discovered (e.g., "this codebase uses X for Y")
  - Gotchas encountered (e.g., "don't forget to update Z when changing W")
  - Useful context (e.g., "the UI components are in packages/ui")
---
```

The learnings section is critical - it helps future iterations avoid repeating mistakes.

## Consolidate Patterns

If you discover a **reusable pattern** that future iterations should know, add it to the `## Codebase Patterns` section at the TOP of progress.txt (create it if it doesn't exist):

```
## Codebase Patterns
- UI components are exported from packages/ui
- Shared types go in packages/types
- Environment validation is in packages/env
- Always run `yarn typecheck` after schema changes
```

Only add patterns that are **general and reusable**, not story-specific details.

## Update AGENTS.md Files

Before committing, check if any edited files have learnings worth preserving in nearby AGENTS.md files:

1. **Identify directories with edited files**
2. **Check for existing AGENTS.md** in those directories or parent directories
3. **Add valuable learnings** - If you discovered something future developers/agents should know

**Examples of good AGENTS.md additions:**

- "When modifying packages/ui, also update the index.ts export"
- "This package uses barrel exports - always re-export from index.ts"
- "Tests require specific environment variables (see .env.test)"

## Quality Requirements

- ALL commits must pass `yarn check-types && yarn lint`
- Do NOT commit broken code
- Keep changes focused and minimal
- Follow existing code patterns in the monorepo

## Browser Testing (If Available)

For any story that changes UI in apps/, verify it works in the browser if you have browser testing tools configured:

1. Navigate to the relevant page
2. Verify the UI changes work as expected
3. Take a screenshot if helpful for the progress log

## Stop Condition

After completing a user story, check if ALL stories have `passes: true`.

If ALL stories are complete and passing, reply with:
<promise>COMPLETE</promise>

If there are still stories with `passes: false`, end your response normally (another iteration will pick up the next story).

## Important

- Work on ONE story per iteration
- Commit frequently
- Keep CI green
- Read the Codebase Patterns section in progress.txt before starting
- This is a monorepo - changes may span multiple packages
