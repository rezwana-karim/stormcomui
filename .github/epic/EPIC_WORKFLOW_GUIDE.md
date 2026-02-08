# Epic & Sub-Issue Workflow Guide

> **TL;DR**: Epic issues are for tracking only—create separate PRs for each sub-issue, NOT a single PR for the Epic.

## Table of Contents
- [What is an Epic Issue?](#what-is-an-epic-issue)
- [PR Strategy: Epic vs Sub-Issues](#pr-strategy-epic-vs-sub-issues)
- [Workflow Diagram](#workflow-diagram)
- [Branch Naming Strategy](#branch-naming-strategy)
- [PR Best Practices](#pr-best-practices)
- [Theme Editor Example](#theme-editor-example)
- [FAQ](#faq)

---

## What is an Epic Issue?

An **Epic** (or umbrella issue) is a **tracking and organizational tool** used to:
- Group related sub-issues by theme, feature, or project phase
- Provide high-level context and acceptance criteria
- Track progress across multiple work items
- Enable better project planning and visibility

**Key Characteristics:**
- ✅ Contains task list linking to sub-issues
- ✅ Stays open until all sub-issues are complete
- ✅ No code is directly implemented "under" an Epic
- ❌ Does NOT have its own PR (code changes happen in sub-issue PRs)

---

## PR Strategy: Epic vs Sub-Issues

### ❌ **Anti-Pattern: Single PR for Epic**

```
DON'T DO THIS:
Epic #204 (Theme Editor)
  └── PR #300 "Implement Theme Editor Epic" ← WRONG!
       └── Sub-PRs for #201, #202, #203
```

**Why this is problematic:**
- Creates unnecessary nesting and complexity
- Makes code review extremely difficult (one massive PR)
- Blocks parallel work on sub-issues
- Doesn't leverage GitHub's built-in issue tracking

### ✅ **Correct Pattern: Independent PRs per Sub-Issue**

```
Epic #204 (Theme Editor) ← Tracking only, no PR
  ├── Issue #201 (P0) → PR #305 "Fix build & autosave" → Closes #201
  ├── Issue #202 (P1) → PR #306 "Add DnD & theme settings" → Closes #202
  └── Issue #203 (P2) → PR #307 "Add media picker & versioning" → Closes #203
```

**Benefits:**
- Each PR is focused and reviewable
- Sub-issues can be worked on in parallel
- Clear separation of concerns
- Easy to track which features are complete
- Facilitates incremental deployment

---

## Workflow Diagram

```mermaid
graph TD
    A[Epic #204: Theme Editor] -->|links to| B[Issue #201: P0 Critical]
    A -->|links to| C[Issue #202: P1 High Priority]
    A -->|links to| D[Issue #203: P2 Medium]
    
    B -->|closes| E[PR #305: Build & Autosave]
    C -->|closes| F[PR #306: DnD & Settings]
    D -->|closes| G[PR #307: Media & Versions]
    
    E -->|merge| H[main branch]
    F -->|merge| H
    G -->|merge| H
    
    H -->|after all PRs merged| I[Close Epic #204 manually]
    
    style A fill:#e1f5ff,stroke:#0366d6,stroke-width:3px
    style B fill:#fff5b1,stroke:#ffd33d
    style C fill:#fff5b1,stroke:#ffd33d
    style D fill:#fff5b1,stroke:#ffd33d
    style E fill:#d4edda,stroke:#28a745
    style F fill:#d4edda,stroke:#28a745
    style G fill:#d4edda,stroke:#28a745
```

---

## Branch Naming Strategy

### Convention
Use descriptive branch names that reference the sub-issue:

```bash
feature/<epic-name>-<priority>-#<issue-number>
```

### Examples (Theme Editor)

```bash
# P0 Critical (Issue #201)
feature/theme-editor-p0-#201
# or more specific:
feature/theme-editor-build-autosave-#201

# P1 High Priority (Issue #202)
feature/theme-editor-p1-#202
# or:
feature/theme-editor-dnd-settings-#202

# P2 Medium (Issue #203)
feature/theme-editor-p2-#203
# or:
feature/theme-editor-media-versions-#203
```

### Alternative Conventions

If your team prefers other patterns:
```bash
# Type-based
feat/theme-editor-#201
fix/theme-editor-build-#201

# Component-based
editor/p0-critical-#201
editor/p1-features-#202
```

---

## PR Best Practices

### 1. PR Title

**Format**: `<type>(<scope>): <description> (#<sub-issue-number>)`

**Examples:**
```
✅ feat(editor): implement build fixes and autosave (#201)
✅ feat(editor): add DnD section reordering (#202)
✅ feat(editor): implement media picker and versioning (#203)
```

### 2. PR Description

Include these sections:

```markdown
## Related Issue
Closes #201

## Summary
[Brief description of changes]

## Changes
- [x] Fixed build issues with Prisma generation
- [x] Implemented autosave with debounce
- [x] Added undo/redo wiring
- [x] Cleaned up committed artifacts

## Testing
- [ ] Build passes locally and in CI
- [ ] Autosave triggers after 2s debounce
- [ ] Undo/redo work correctly

## Screenshots/Demo
[If applicable]

## Epic Context
Part of Epic #204 (Theme Editor Implementation)
```

### 3. Linking Issues

Use GitHub's closing keywords to auto-close sub-issues:

```markdown
Closes #201
Fixes #201
Resolves #201
```

**⚠️ Important:** Link the **sub-issue**, NOT the Epic!

```markdown
❌ Closes #204  ← Don't close the Epic from a sub-issue PR!
✅ Closes #201  ← Close the specific sub-issue
```

### 4. Epic Reference (Optional)

Mention the Epic for context, but don't close it:

```markdown
Part of #204 (Theme Editor Epic)
```

---

## Theme Editor Example

### Epic Issue (#204) Setup

The Epic should have a task list that links to sub-issues:

```markdown
## Tasks
- [ ] #201 - P0 Critical: Build, Live Preview, Autosave & Repo Hygiene
- [ ] #202 - P1 High Priority: DnD, Add/Remove Sections, Theme Settings
- [ ] #203 - P2 Medium: Block-level Editing, Media Picker, Draft/Publish

## Acceptance Criteria
- All sub-issues (#201, #202, #203) are complete and merged
- Theme editor is fully functional in production
```

GitHub will automatically check off items when sub-issues are closed!

### Implementation Workflow

**Step 1: Start with P0 (Issue #201)**

```bash
# Create branch
git checkout -b feature/theme-editor-p0-#201

# Implement P0 fixes
# ... make changes ...

# Commit and push
git add .
git commit -m "feat(editor): fix build and implement autosave (#201)"
git push origin feature/theme-editor-p0-#201

# Open PR #305
gh pr create --title "feat(editor): fix build and autosave (#201)" \
             --body "Closes #201\n\nPart of #204 (Theme Editor Epic)"
```

**Step 2: After PR #305 is merged**

Issue #201 automatically closes ✅
Epic #204 task list updates automatically ✅

**Step 3: Continue with P1 (Issue #202)**

```bash
# Start from latest main
git checkout main
git pull

# Create new branch
git checkout -b feature/theme-editor-p1-#202

# Implement P1 features
# ... make changes ...

# Open PR #306
gh pr create --title "feat(editor): add DnD and theme settings (#202)" \
             --body "Closes #202\n\nPart of #204"
```

**Step 4: Repeat for P2 (Issue #203)**

```bash
git checkout main
git pull
git checkout -b feature/theme-editor-p2-#203

# ... implement and create PR #307
```

**Step 5: Close Epic Manually**

After all sub-issues are merged:

1. Verify all tasks in Epic #204 are checked ✅
2. Add a closing comment summarizing completion
3. Manually close Epic #204

```markdown
All sub-issues complete! Theme Editor implementation finished:
- ✅ #201 (P0) - Build & Autosave
- ✅ #202 (P1) - DnD & Settings  
- ✅ #203 (P2) - Media & Versions

Closing Epic.
```

---

## FAQ

### Q: Should I create a PR for the Epic issue?

**A: No.** Epic issues are for tracking only. Create PRs for each sub-issue instead.

### Q: Can I work on multiple sub-issues in the same PR?

**A: Avoid it.** Keep PRs focused on a single sub-issue for easier review and testing. If sub-issues are very small, consider combining them at the issue level first.

### Q: Should sub-issue branches be based off each other?

**A: Generally no.** Each sub-issue branch should be based on `main` (or your default branch) to enable parallel work and independent merging.

**Exception:** If P2 has a hard dependency on P1, you can:
1. Merge P1 first
2. Base P2 branch on updated `main`

Or, if P1 isn't merged yet:
1. Base P2 branch on P1 branch temporarily
2. Rebase onto `main` once P1 is merged

### Q: How do I handle conflicts between sub-issue PRs?

**A: Use standard Git workflow:**
1. Merge the first PR
2. Rebase subsequent PRs on updated `main`
3. Resolve conflicts in feature branches before merging

### Q: When should I close the Epic?

**A: Manually close after all sub-issues are complete.** GitHub doesn't auto-close Epics when sub-issues close (this is intentional—Epics often need manual verification before closure).

### Q: Can I have nested Epics?

**A: Yes, but keep it simple.** For large projects:
- Level 1: Master Epic (e.g., "Theme System Overhaul")
- Level 2: Feature Epics (e.g., "Theme Editor", "Theme Marketplace")
- Level 3: Sub-issues (e.g., "P0 Critical", "P1 Features")

Avoid going deeper than 3 levels.

### Q: What if a sub-issue is too large?

**A: Break it down further.** Convert the large sub-issue into a smaller Epic with its own sub-issues:

```
Epic #204 (Theme Editor)
  ├── Epic #201 (P0 Critical) ← Became its own Epic!
  │    ├── Issue #210 (Build Fixes)
  │    ├── Issue #211 (Autosave)
  │    └── Issue #212 (Repo Cleanup)
  ├── Issue #202 (P1)
  └── Issue #203 (P2)
```

---

## Additional Resources

- [GitHub Issues Best Practices](https://docs.github.com/en/issues/tracking-your-work-with-issues/about-issues)
- [Linking Pull Requests to Issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/linking-a-pull-request-to-an-issue)
- [GitHub Project Planning](https://docs.github.com/en/issues/planning-and-tracking-with-projects)
- [Agile Epic Management](https://www.atlassian.com/agile/project-management/epics)

---

## Summary

✅ **DO:**
- Create Epic issues for high-level tracking
- Create separate PRs for each sub-issue
- Use task lists in Epic descriptions
- Link sub-issues with `Closes #XXX` in PRs
- Base sub-issue branches on `main`
- Manually close Epic after all sub-issues complete

❌ **DON'T:**
- Create a single PR for an Epic
- Nest PRs under an "Epic PR"
- Close the Epic from sub-issue PRs
- Create deep dependency chains between sub-issues

---

**Questions?** Open a discussion or ask in your team's communication channel.
