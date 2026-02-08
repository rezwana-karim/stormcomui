# Epic #204 - Recommended Issue Description Update

Use this template to update the Epic issue #204 for better tracking:

---

## Title
Theme Editor — Epic: Implementation Plan & Tracking (umbrella)

## Description

### Overview
This Epic tracks the complete implementation of the Theme Editor feature across three priority phases (P0/P1/P2).

### Sub-Issues

#### Phase 0: Critical (P0)
- [ ] #201 - Build, Live Preview Reliability, Autosave & Repo Hygiene
  - Build & environment setup
  - Live preview reliability & inspector polish
  - Autosave & undo/redo wiring
  - Repository hygiene

#### Phase 1: High Priority (P1)
- [ ] #202 - DnD, Add/Remove Sections, Theme Settings
  - Section drag-and-drop with keyboard accessibility
  - Add/Remove section flows with visibility toggles
  - Color schemes & typography settings

#### Phase 2: Medium (P2)
- [ ] #203 - Block-level Editing, Media Picker, Draft/Publish & Versions
  - Block-level editing within sections
  - Media picker with upload & free-image integration
  - Draft/publish workflow with version history

### Acceptance Criteria
- [ ] All sub-issues (#201, #202, #203) are completed and merged
- [ ] Theme editor is fully functional and deployed to production
- [ ] Documentation updated with usage guides
- [ ] Performance metrics meet requirements (load time, responsiveness)

### Implementation Notes

**Branch Strategy:** Each sub-issue gets its own branch based on `main`
```
feature/theme-editor-p0-#201
feature/theme-editor-p1-#202
feature/theme-editor-p2-#203
```

**PR Strategy:** 
- Create **separate PRs** for each sub-issue (not a single Epic PR)
- Each PR should reference its sub-issue: `Closes #201`
- PRs can be worked on sequentially or in parallel (if no dependencies)

**See:** [Epic Workflow Guide](.github/EPIC_WORKFLOW_GUIDE.md) for detailed instructions

### Timeline
- **P0 (Critical):** Week 1-2
- **P1 (High):** Week 3-4
- **P2 (Medium):** Week 5-6

### Dependencies
- Prisma database schema
- shadcn/ui components
- Next.js 16 App Router
- TypeScript strict mode

### Related Documentation
- [Theme Editor Implementation Plan](../docs/THEME-EDITOR-IMPLEMENTATION-PLAN.md)
- [Epic Workflow Guide](.github/EPIC_WORKFLOW_GUIDE.md)
- [Storefront Types](../src/lib/storefront/types.ts)

### Labels
- `enhancement`
- `type:epic`
- `theme-editor`

### Milestone
Theme Editor v1.0

### Project Board
Add to: [Theme Editor Project Board](link-if-exists)

---

## When This Epic is Complete

After all sub-issues are merged and verified:

1. ✅ Verify all tasks above are checked
2. ✅ Confirm feature works in production
3. ✅ Update documentation
4. ✅ Add closing summary comment
5. ✅ Close this Epic manually

---

**Note:** This is a tracking issue. Do not create a PR that references "Closes #204". Each sub-issue will have its own PR.
