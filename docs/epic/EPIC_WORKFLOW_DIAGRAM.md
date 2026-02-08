# Epic Workflow - Visual Diagram

## Overview: How Epic Issues Work

```
┌─────────────────────────────────────────────────────────────────┐
│                     Epic #204: Theme Editor                      │
│                      (Tracking Only - No PR)                     │
│                                                                   │
│  Task List:                                                       │
│  ☐ #201 - P0 Critical                                           │
│  ☐ #202 - P1 High Priority                                      │
│  ☐ #203 - P2 Medium                                             │
└───────────────────┬─────────────────────────────────────────────┘
                    │
                    │ Links to (but no PRs created for Epic itself)
                    │
        ┌───────────┴───────────┬────────────────────┐
        │                       │                    │
        ▼                       ▼                    ▼
┌──────────────┐        ┌──────────────┐    ┌──────────────┐
│ Issue #201   │        │ Issue #202   │    │ Issue #203   │
│ P0 Critical  │        │ P1 High Pri  │    │ P2 Medium    │
└──────┬───────┘        └──────┬───────┘    └──────┬───────┘
       │                       │                    │
       │ Closes                │ Closes             │ Closes
       ▼                       ▼                    ▼
┌──────────────┐        ┌──────────────┐    ┌──────────────┐
│   PR #305    │        │   PR #306    │    │   PR #307    │
│ Build & Save │        │ DnD & Settings│   │ Media & Vers │
└──────┬───────┘        └──────┬───────┘    └──────┬───────┘
       │                       │                    │
       │ Merges into           │ Merges into        │ Merges into
       └───────────┬───────────┴────────────────────┘
                   ▼
           ┌──────────────┐
           │ main branch  │
           └──────┬───────┘
                  │
                  │ After all PRs merged
                  ▼
          ┌──────────────────┐
          │ Manually close   │
          │   Epic #204      │
          └──────────────────┘
```

## Branch Strategy

```
main
  │
  ├─ feature/theme-editor-p0-#201 ──→ PR #305 ──→ merge ──┐
  │                                                         │
  ├─ feature/theme-editor-p1-#202 ──→ PR #306 ──→ merge ──┤
  │                                                         │
  └─ feature/theme-editor-p2-#203 ──→ PR #307 ──→ merge ──┤
                                                            │
                                                            ▼
                                                          main
                                                       (all features)
```

## Timeline View

```
Week 1-2: P0 (Critical)
═══════════════════════════════════════
Branch: feature/theme-editor-p0-#201
Tasks:  Build fixes, autosave, cleanup
PR:     #305
Status: [████████░░] 80%

Week 3-4: P1 (High Priority)
═══════════════════════════════════════
Branch: feature/theme-editor-p1-#202
Tasks:  DnD, add/remove, theme settings
PR:     #306
Status: [████░░░░░░] 40%

Week 5-6: P2 (Medium)
═══════════════════════════════════════
Branch: feature/theme-editor-p2-#203
Tasks:  Blocks, media, draft/publish
PR:     #307
Status: [░░░░░░░░░░] 0% (not started)
```

## Decision Tree: Epic vs Sub-Issue PR

```
                    ┌─────────────────┐
                    │ Need to create  │
                    │     a PR?       │
                    └────────┬────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
        ┌───────▼──────┐          ┌──────▼──────┐
        │ Epic Issue?  │          │ Sub-Issue?  │
        │   (#204)     │          │ (#201-203)  │
        └───────┬──────┘          └──────┬──────┘
                │                         │
                │                         │
        ┌───────▼──────────┐      ┌──────▼─────────┐
        │ ❌ NO PR!        │      │ ✅ CREATE PR!  │
        │                  │      │                │
        │ Epic is for      │      │ PR closes this │
        │ tracking only    │      │ specific issue │
        └──────────────────┘      └────────────────┘
```

## PR Relationship Matrix

| Epic #204 | Sub-Issue #201 | Sub-Issue #202 | Sub-Issue #203 |
|-----------|----------------|----------------|----------------|
| 📋 Track | ✅ PR #305     | ✅ PR #306     | ✅ PR #307     |
| No PR     | Closes #201    | Closes #202    | Closes #203    |
| Open      | ✓ Merged       | ⏳ In Review   | 📝 Draft       |

## Anti-Pattern Warning

```
❌ WRONG APPROACH
═══════════════════════════════════════════════════════════
Epic #204
  └── PR #999 "Implement entire Theme Editor Epic"
       ├── Commits for #201
       ├── Commits for #202
       └── Commits for #203
       
Problems:
- Single massive PR (hard to review)
- Can't merge incrementally
- Blocks parallel work
- Risk of conflicts
- All-or-nothing deployment
```

```
✅ CORRECT APPROACH
═══════════════════════════════════════════════════════════
Epic #204 (no PR, just tracking)
  │
  ├── Issue #201 → PR #305 (focused, reviewable) → merge
  ├── Issue #202 → PR #306 (focused, reviewable) → merge
  └── Issue #203 → PR #307 (focused, reviewable) → merge
  
Benefits:
- Small, focused PRs
- Incremental merging
- Parallel development
- Easy rollback
- Better code review
```

## State Transitions

```
Epic Lifecycle:
═══════════════
Open ──→ [Sub-issues complete] ──→ Manually Close

Sub-Issue Lifecycle:
════════════════════
Open ──→ PR Created ──→ PR Merged ──→ Auto-Close

Example Flow:
═════════════
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│ Epic #204│     │Issue #201│     │ PR #305  │     │Issue #201│
│  OPEN    │────▶│  OPEN    │────▶│  OPEN    │────▶│  CLOSED  │
└──────────┘     └──────────┘     └────┬─────┘     └──────────┘
                                        │
                                        │ Merge
                                        ▼
                                  ┌──────────┐
                                  │  main    │
                                  └──────────┘
```

## Summary Checklist

```
For Epic #204:
─────────────
☐ Create Epic issue with task list
☐ Link to sub-issues (#201, #202, #203)
☐ Add labels and milestone
☐ DO NOT create a PR
☐ Keep Epic open until all sub-issues complete
☐ Manually close Epic when done

For Sub-Issues (#201, #202, #203):
───────────────────────────────────
☐ Create feature branch from main
☐ Implement changes
☐ Create PR with "Closes #XXX" 
☐ Reference Epic with "Part of #204"
☐ Merge PR (auto-closes sub-issue)
☐ Repeat for next sub-issue
```

---

**Key Takeaway:** Epic issues organize work, but actual code changes happen in sub-issue PRs.
