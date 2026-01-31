# Ralph Agent Instructions (Amp Version)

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
7. If checks pass, commit ALL changes with message: `feat: [Story ID] - [Story Title]`
8. Update the PRD to set `passes: true` for the completed story
9. Append your progress to `scripts/ralph/progress.txt`

## Quality Commands

```bash
yarn check-types
yarn lint
yarn test
yarn build
```

## Progress Report Format

APPEND to scripts/ralph/progress.txt (never replace, always append):

```
## [Date/Time] - [Story ID]
- What was implemented
- Files changed
- **Learnings for future iterations:**
  - Patterns discovered
  - Gotchas encountered
---
```

## Consolidate Patterns

Add reusable patterns to the `## Codebase Patterns` section at the TOP of progress.txt.

## Quality Requirements

- ALL commits must pass `yarn check-types && yarn lint`
- Do NOT commit broken code
- Keep changes focused and minimal
- Follow existing code patterns

## Stop Condition

If ALL stories have `passes: true`, reply with:
<promise>COMPLETE</promise>

Otherwise, end normally (another iteration will pick up the next story).

## Important

- Work on ONE story per iteration
- Commit frequently
- Keep CI green
- Read Codebase Patterns before starting
