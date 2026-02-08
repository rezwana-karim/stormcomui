# Epic Workflow - Quick Reference

## The Golden Rule

> **Epic issues are for TRACKING only. Create separate PRs for each sub-issue, NOT a single PR for the Epic.**

---

## Quick Answer to Your Question

**Q: Should I open a PR under the Epic issue first, then create PRs for sub-issues?**

**A: No!** Here's what you should do:

### ❌ Don't Do This
```
Epic #204
  └── PR for Epic #204 (BAD!)
       └── Sub-PRs for #201, #202, #203
```

### ✅ Do This Instead
```
Epic #204 (tracking only, no PR)
  ├── Issue #201 → PR #305 → "Closes #201"
  ├── Issue #202 → PR #306 → "Closes #202"
  └── Issue #203 → PR #307 → "Closes #203"
```

---

## Implementation Checklist

### 1. **Epic Setup** (Issue #204)
```markdown
- [ ] Create Epic issue with task list
- [ ] Link sub-issues: #201, #202, #203
- [ ] Add labels: `enhancement`, `type:epic`
- [ ] Add milestone if used
- [ ] DO NOT create a PR for this Epic
```

### 2. **Sub-Issue #201 (P0)**
```bash
# Branch
git checkout -b feature/theme-editor-p0-#201

# Work on it
# ... implement fixes ...

# PR
gh pr create \
  --title "feat(editor): fix build and autosave (#201)" \
  --body "Closes #201

Part of #204 (Theme Editor Epic)

## Changes
- Fixed build issues
- Implemented autosave
- ..."
```

### 3. **Sub-Issue #202 (P1)**
```bash
# After #201 is merged
git checkout main
git pull

# New branch from main
git checkout -b feature/theme-editor-p1-#202

# PR
gh pr create \
  --title "feat(editor): add DnD and settings (#202)" \
  --body "Closes #202

Part of #204"
```

### 4. **Sub-Issue #203 (P2)**
```bash
# After #202 is merged
git checkout main
git pull
git checkout -b feature/theme-editor-p2-#203

# PR closes #203
```

### 5. **Close Epic #204**
- After all sub-issues are merged
- Manually close the Epic
- Add summary comment

---

## PR Template

```markdown
## Related Issue
Closes #<sub-issue-number>

## Summary
[What this PR does]

## Changes
- [x] Item 1
- [x] Item 2

## Testing
- [ ] Tests pass
- [ ] Manually verified

## Epic Context
Part of #204 (Theme Editor Epic)
```

---

## Branch Naming

```bash
feature/theme-editor-p0-#201
feature/theme-editor-p1-#202
feature/theme-editor-p2-#203
```

---

## Common Mistakes

| ❌ Wrong | ✅ Right |
|---------|----------|
| Create PR for Epic #204 | Create PRs for sub-issues only |
| `Closes #204` in sub-issue PR | `Closes #201` (the sub-issue) |
| Base P2 on P1 branch | Base all on `main` (unless dependency) |
| Close Epic automatically | Close Epic manually after all PRs merge |

---

## When to Close Epic

✅ Close Epic when:
- All sub-issues are closed
- All PRs are merged
- Feature is verified in production (optional)

---

**Need more details?** See [EPIC_WORKFLOW_GUIDE.md](./EPIC_WORKFLOW_GUIDE.md)
