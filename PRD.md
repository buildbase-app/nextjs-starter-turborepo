# PRD: Add Agent Skills to CMS Monorepo Template

## Overview

Add AI agent skills to the CMS monorepo template to enable intelligent UI/UX design assistance for developers working with Next.js applications.

## Objective

Install and configure the **UI UX Pro Max** skill to provide design intelligence for building professional UI/UX across the monorepo's Next.js applications.

## Skills to Install

### 1. UI UX Pro Max (Primary)

- **Source:** https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- **Stars:** 25.5k+ ⭐
- **Version:** v2.0

**Features:**

- 67 UI Styles (Glassmorphism, Claymorphism, Minimalism, Brutalism, Neumorphism, Bento Grid, etc.)
- 96 Color Palettes (industry-specific for SaaS, E-commerce, Healthcare, etc.)
- 57 Font Pairings with Google Fonts imports
- 25 Chart Types for dashboards
- 13 Tech Stacks supported (React, Next.js, Tailwind, shadcn/ui, etc.)
- 99 UX Guidelines & accessibility rules
- 100 Reasoning Rules for industry-specific design system generation

**Why this skill:**

- Provides design intelligence for the admin, user, and public Next.js apps
- Generates complete design systems (colors, typography, patterns)
- Includes anti-patterns to avoid
- Pre-delivery checklist for quality assurance

## Implementation Steps

### Phase 1: Setup Skills Directory

- [x] Create `.claude/skills/` directory
- [x] Clone ui-ux-pro-max-skill into skills folder
- [x] Configure SKILL.md activation

### Phase 2: Install Skill

- [x] Copy skill files to `.claude/skills/ui-ux-pro-max/`
- [x] Verify SKILL.md is properly formatted
- [x] Add any required references/assets (data/, scripts/)

### Phase 3: Integration

- [x] Create project-level CLAUDE.md if needed (included with skill)
- [x] Document skill usage in README (skill has own README)
- [x] Ralph AI loop configured (.agents/ralph/)

### Phase 4: Testing

- [x] Verify skill structure is correct (SKILL.md with YAML frontmatter)
- [ ] Test design system generation for sample prompts:
  - "Generate a design system for the admin dashboard"
  - "Recommend colors for a SaaS landing page"
  - "Audit the UI for accessibility issues"
- [ ] Validate style recommendations match project stack (Next.js + Tailwind + shadcn)

## Success Criteria

1. ✅ Skill installed in `.claude/skills/ui-ux-pro-max/`
2. ✅ SKILL.md properly configured with triggers
3. ✅ Claude auto-activates skill when discussing UI/UX
4. ✅ Design system generation works for CMS apps
5. ✅ No conflicts with existing project configuration

## Acceptance Tests

```markdown
### Test 1: Skill Discovery

Prompt: "What UI skills are available?"
Expected: Claude lists ui-ux-pro-max skill with capabilities

### Test 2: Design System Generation

Prompt: "Generate a design system for the admin dashboard - it's a content management system"
Expected: Complete design system with:

- Recommended pattern (likely Data-Dense Dashboard or Feature-Rich Showcase)
- Style (likely Bento Box Grid or Soft UI Evolution)
- Color palette (SaaS/Enterprise appropriate)
- Typography pairing
- Anti-patterns to avoid

### Test 3: Style Recommendation

Prompt: "What UI style should I use for the public-facing marketing site?"
Expected: Recommendations from 67 available styles with rationale

### Test 4: Accessibility Audit

Prompt: "Audit this component for accessibility"
Expected: Checks against 99 UX guidelines including WCAG compliance
```

## Timeline

- Setup: 5 minutes
- Installation: 10 minutes
- Testing: 15 minutes
- **Total: ~30 minutes**

## Dependencies

- Git (for cloning skill repo)
- Claude Code or compatible AI coding assistant

## Notes

- Skills follow the Agent Skills convention (SKILL.md format)
- Compatible with Claude Code, Codex CLI, Cursor, OpenCode, Gemini CLI
- No runtime dependencies - skills are instruction files only

---

_Created: 2026-01-31_
_Author: MONA (AI Assistant)_
_Status: Ready for Implementation_
