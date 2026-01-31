# Ralph - Autonomous AI Agent Loop

Ralph is an autonomous AI coding agent that runs Claude Code (or Amp) repeatedly until all PRD items are complete.

Based on: https://github.com/snarktank/ralph

## Prerequisites

- **jq** - JSON processor (`brew install jq`)
- **Claude Code** - `npm install -g @anthropic-ai/claude-code` (or `amp` if using Amp)
- **Git** - Your project should be a git repo

## Quick Start

### 1. Create Your PRD

Write a Product Requirements Document with user stories. See `prd.json.example` for the format.

```bash
# Copy the example and modify it
cp scripts/ralph/prd.json.example scripts/ralph/prd.json
```

### 2. Edit prd.json

Update the PRD with your actual user stories:

```json
{
  "project": "My Feature",
  "branchName": "ralph/my-feature",
  "description": "What this feature does",
  "userStories": [
    {
      "id": "US-001",
      "title": "First task",
      "description": "As a user, I want X so that Y",
      "acceptanceCriteria": [
        "Specific criterion 1",
        "Specific criterion 2",
        "yarn check-types passes"
      ],
      "priority": 1,
      "passes": false,
      "notes": ""
    }
  ]
}
```

### 3. Run Ralph

```bash
# From project root
./scripts/ralph/ralph.sh

# Or with options
./scripts/ralph/ralph.sh --tool claude 20  # 20 iterations max
./scripts/ralph/ralph.sh --tool amp 10     # Use Amp instead of Claude
```

## How It Works

1. **Fresh Context Per Iteration** - Each run spawns a new Claude/Amp instance
2. **One Story Per Iteration** - Picks the highest priority incomplete story
3. **Quality Gates** - Runs `yarn typecheck && yarn lint` before committing
4. **Progress Tracking** - Updates `prd.json` and `progress.txt`
5. **Auto-Archive** - Previous runs are archived when starting a new feature

## Key Files

| File               | Purpose                                             |
| ------------------ | --------------------------------------------------- |
| `ralph.sh`         | Main loop script                                    |
| `CLAUDE.md`        | Prompt template for Claude Code                     |
| `prd.json`         | Your user stories (modify this!)                    |
| `prd.json.example` | Example PRD format                                  |
| `progress.txt`     | Learnings and patterns (persists across iterations) |
| `archive/`         | Previous completed runs                             |

## Writing Good User Stories

### Right-sized (one iteration):

- Add a component to packages/ui
- Create a new API route
- Add a database migration
- Implement a single hook

### Too big (split these):

- "Build the entire dashboard"
- "Add authentication"
- "Refactor the API layer"

### Acceptance Criteria Rules:

- Must be **verifiable**, not vague
- Always include `yarn check-types passes`
- For UI changes: `Verify in browser using dev-browser skill`

## Progress File

The `progress.txt` file persists learnings across iterations:

```
## Codebase Patterns
- UI components use barrel exports from packages/ui
- Always update turbo.json when adding new packages

---
## 2024-01-15 14:30 - US-001
- Added Button component to packages/ui
- Files: packages/ui/src/Button.tsx, packages/ui/src/index.ts
- Learnings: Remember to export from index.ts
---
```

## Troubleshooting

### "No prd.json found"

Create your PRD first: `cp prd.json.example prd.json` and edit it.

### "jq: command not found"

Install jq: `brew install jq`

### Iteration running too long

Your user stories might be too big. Split them into smaller tasks.

### Broken code getting committed

Ralph should not commit if `yarn typecheck` fails. Check your quality commands in CLAUDE.md.
